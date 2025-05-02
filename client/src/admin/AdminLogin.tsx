import React from "react";
import "@/index.css";

export default function AdminLogin() {
  const facebook_client_id = "1861644621329352";
  const facebook_client_secret = "35a7667b19849344155efb3ed43ecdcb";
  const facebook_redirect_uri =
    "https://d8f1a05e-e1ae-4420-af47-45215c875af5-00-1smqf3ttnvnen.kirk.replit.dev/admin";

  const facebook_auth_url = `
  https://www.facebook.com/v22.0/dialog/oauth?
  client_id=${facebook_client_id}
  &redirect_uri=${facebook_redirect_uri}
  &state=${Math.random().toString(36).substring(3, 14)}
  &scope=public_profile,email,ads_management,instagram_basic,instagram_content_publish,pages_read_engagement
  `;

  const facebook_token_url =
    "https://graph.facebook.com/v22.0/oauth/access_token";

  const handleFacebookLogin = () => {
    location.href = facebook_auth_url.replaceAll(" ", "");
  };

  return (
    <div className="flex justify-center items-center w-full min-h-[300px]">
      <button
        className="w-[80px] h-[25px] border border-black"
        onClick={handleFacebookLogin}
      >
        Link
      </button>
    </div>
  );
}
