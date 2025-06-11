// import {uploadScheduledPost} from "./../../../server/utils/schedule";

export default function AdminLogin() {
  
  async function handleScheduledPost() {
    const response = await fetch("/api/scheduled-posts");
    const result = await response.json();
    console.log(`result : ${JSON.stringify(result)}`);
  }
  


  

  return (
      <div className="grid grid-cols-2 xl:grid-cols-3 gap-4 xl:gap-8">
        <button
          onClick={handleScheduledPost}
          >handle schedule</button>
      </div>
  );
}
