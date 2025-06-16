import { storage } from "../storage";
import { type InsertPost } from "../../shared/schema";
import pLimit from "p-limit";

//포스팅 미디어 생성
async function createMediaContainer(post:any):Promise<string> {
  const url = `https://graph.instagram.com/${process.env.VITE_INSTAGRAM_API_VERSION}/${post.businessId}/media`;
  const payload = {
    image_url: `${process.env.VITE_SERVER_URL}${post.imageUrl}`,
    caption: post.caption,
    access_token: post.accessToken,
  };
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if(!response.ok) throw new Error(`Failed to create media container: ${response.statusText}`);
  const result = await response.json();
  result['postId'] = post.id;
  result['accessToken'] = post.accessToken;
  result['businessId'] = post.businessId;
  return result;
}

//포스팅 미디어 게시 요청
async function publishMediaContainer(container:any, maxRetries = 3, delayMs = 3000):Promise<any> {
  const url = `https://graph.instagram.com/${process.env.VITE_INSTAGRAM_API_VERSION}/${container.businessId}/media_publish`;
  for(let attempt = 1; attempt < maxRetries; attempt++) {
    if(attempt > 1) await new Promise((resolve) => setTimeout(resolve, delayMs));
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        creation_id: container.id,
        access_token: container.accessToken,
      }),
    });
    if(response.ok) {
      const result = await response.json();
      return result;
    }
  }
  throw new Error(`Failed to publish media container after multiple attempts`);
}

//포스팅 처리
async function publishPost(post:any):Promise<any> {
  const container = await createMediaContainer(post);
  const resultPublishPost = await publishMediaContainer(container);
  if(!resultPublishPost.id) throw new Error(`resultPublish.id not found ${resultPublishPost}`);
  return resultPublishPost;
}

//인스타 업데이트 후 DB post 정보 업데이트
async function updatePostData(postId:number):Promise<any> {
  const updateData: Partial<InsertPost> = {};
  updateData.status = 'published';
  updateData.publishedAt = new Date();
  return await storage.updatePost(postId, updateData);
}

export async function uploadScheduledPost() {
  //동시실행 작업개수 제어
  const limit = pLimit(3);
  
  try {
    //스케줄링된 포스트 가져오기
    const scheduledPosts = await storage.getScheduledPosts();
    // console.log(`\n\nscheduledPosts : ${JSON.stringify(scheduledPosts)}\n\n`);
    
    if(scheduledPosts.length === 0) {
      // console.log(`\n\n[node cron : uploadScheduledPost] - no scheduled posts\n\n`);
      return `[node cron : uploadScheduledPost] - no scheduled posts`;
    }
    //스케줄링된 포스트를 순차적으로 처리
    const publishTask = scheduledPosts.map(async (post) => limit(() => publishPost(post)));
    const publishResult = await Promise.allSettled(publishTask);
    console.log(`\n\npublishResult : ${JSON.stringify(publishResult)}`);

    //퍼블리쉬된 포스트 정보 업데이트 순차처리
    const updatePostTask = scheduledPosts.map((post, index) => {
      const postId = post.id;
      const result = publishResult[index];
      if(result.status === 'fulfilled' && result.value.id) return limit(() => updatePostData(postId));
    });
    const updatePostResult = await Promise.allSettled(updatePostTask);
    console.log(`\nupdatePostResult : ${JSON.stringify(updatePostResult)}\n\n`);
  } catch (error) {
    console.error(`\n\n[node cron : uploadScheduledPost Err] - ${error}\n\n`);
    return error;
  }
}
