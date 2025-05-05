import React, { useEffect, useState } from "react";
import dotenv from "dotenv";
import "@/index.css";

dotenv.config();

export default function AdminLogin() {
  
  /* 페이스북 로그인 api 관련 사항 (차후 사용할지 모르니 일단 구성해둠)
  const facebook_login_api_app_id = "1861644621329352";
  const facebook_login_api_app_secret = "35a7667b19849344155efb3ed43ecdcb";
  const facebook_request_scope = "public_profile,email,ads_management,instagram_basic,instagram_content_publish,pages_read_engagement";
  const facebook_auth_url = `
  https://www.facebook.com/v22.0/dialog/oauth?
  client_id=${facebook_login_api_app_id}
  &redirect_uri=${redirect_uri}
  &state=${Math.random().toString(36).substring(3, 14)}
  &scope=${facebook_request_scope}
  `;
  const facebook_token_url =
    "https://graph.facebook.com/v22.0/oauth/access_token";
  */

  // 인스타그램 로그인 api 관련 사항 관련 상수는 PROCESS.ENV 에서 가져옴
  const instagram_auth_url = `
  https://www.instagram.com/oauth/authorize
  ?enable_fb_login=0
  &force_authentication=1
  &client_id=${process.env.INSTAGRAM_CLIENT_ID}
  &redirect_uri=${process.env.INSTAGRAM_REDIRECT_URI}
  &response_type=code
  &scope=${process.env.INSTAGRAM_SCOPE}
  `;

  const get_token = async (code: String) => {
    try {
      const response = await fetch(
        `https://api.instagram.com/oauth/access_token`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({code}),
        },
      );
      if (!response.ok) {
        throw new Error(`response not ok : ${response.status}`);
      }
      const data = await response.json();
      console.log("data : " + JSON.stringify(data));
    } catch (error) {
      console.log("get token err : " + error);
    }
  };

  const get_long_live_token = async (token: String) => {
    const reqUri = `
    https://graph.instagram.com/access_token
    ?grant_type=ig_exchange_token
    &client_secret=${process.env.INSTAGRAM_CLIENT_SECRET}
    &access_token=${token}
    `;
    const response = await fetch(reqUri.replaceAll(" ", ""), {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });
  };

  const get_long_live_refresh_token = async (token: String) => {
    const reqUri = `
    https://graph.instagram.com/refresh_access_token
    ?grant_type=ig_refresh_token
    &access_token=${token}
    `;
    const response = await fetch(reqUri.replaceAll(" ", ""), {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });
  };

  const get_instagram_profile = async (
    user_instagram_id: String,
    token: String,
  ) => {
    const reqUri = `
    https://graph.instagram.com/v22.0/${user_instagram_id}
    ?fields=user_id,username,name,biography,has_profile_pic,profile_picture_url
    &access_token=${token}
    `;
    const response = await fetch(reqUri.replaceAll(" ", ""), {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });
  };

  const get_instagram_media = async (
    user_instagram_id: String,
    token: String,
  ) => {
    const reqUri = `
      https://graph.instagram.com/v22.0/${user_instagram_id}/media
      ?fields=id,caption,media_type,media_url,permalink,thumbnail_url,timestamp,username
      &access_token=${token}
    `;
    const response = await fetch(reqUri.replaceAll(" ", ""), {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });
  };

  const handleAPILogin = () => {
    location.href = instagram_auth_url.replaceAll(" ", "");
  };

  const [myCode, setMyCode] = useState("");

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get("code");
    if (code) {
      setMyCode(code);
      // get_token(code);
    }
  }, []);

  return (
    <div className="flex flex-col gap-[30px] justify-center items-center w-full min-h-[300px]">
      <button
        className="w-[80px] h-[25px] border border-black"
        onClick={handleAPILogin}
      >
        Link
      </button>
      <input
        className="w-[600px] miin-h-[28px] border border-gray"
        value={myCode}
        onChange={(e) => setMyCode(e.target.value)}
      />
      <button
        className="w-[80px] h-[25px] border border-black"
        onClick={()=>{get_token(myCode);}}
      >
        get token
      </button>
    </div>
  );
}
