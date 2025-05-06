import React, { useEffect, useState } from "react";
import "@/index.css";


export default function AdminLogin() {
  type InstagramProfile = {
    id: string;
    username: string;
    name?: string; // name은 비공식 필드일 수 있어서 optional 처리
    biography?: string;
    profile_picture_url?: string;
  };

  type InstagramMediaItem = {
    id: string;
    caption?: string;
    media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';
    media_url: string;
    permalink: string;
    thumbnail_url?: string; // 영상인 경우 제공됨
    timestamp: string;
    username: string;
  };

  type InstagramMediaResponse = {
    data: InstagramMediaItem[];
  };
  
  const [code, setCode] = useState('');
  const [token, setToken] = useState('');
  const [userId, setUserId] = useState('');
  const [profile, setProfile] = useState<InstagramProfile | null>(null);
  const [media, setMedia] = useState<InstagramMediaItem[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const instagramAuthUrl = `https://www.instagram.com/oauth/authorize?enable_fb_login=0&force_authentication=1&client_id=${import.meta.env.VITE_INSTAGRAM_CLIENT_ID}&redirect_uri=${import.meta.env.VITE_INSTAGRAM_REDIRECT_URI}&response_type=code&scope=${import.meta.env.VITE_INSTAGRAM_SCOPE}`;

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const codeParam = urlParams.get('code');
    if (codeParam) {
      setCode(codeParam);
    }
  }, []);

  useEffect(() => {
    if (code) {
      fetchToken(code);
      console.log('code:' + code);
    }
  }, [code]);


  const fetchToken = async (authCode: string) => {
    try {
      setLoading(true);
      const res = await fetch('/api/instagram-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: authCode }),
      });

      if (!res.ok) throw new Error(`res.status error: ${res.status}`);
      const data = await res.json();
      console.log('token data:' + data);

      setToken(data.access_token);
      setUserId(data.user_id);
    } catch (err) {
      setError(`토큰 요청 실패 : ${err}`);
    } finally {
      setLoading(false);
    }
  };

  // const get_long_live_token = async (token: String) => {
  //   const reqUri = `
  //   https://graph.instagram.com/access_token
  //   ?grant_type=ig_exchange_token
  //   &client_secret=${import.meta.env.VITE_INSTAGRAM_CLIENT_SECRET}
  //   &access_token=${token}
  //   `;
  //   const response = await fetch(reqUri.replaceAll(" ", ""), {
  //     method: "GET",
  //     headers: { "Content-Type": "application/json" },
  //   });
  // };

  // const get_long_live_refresh_token = async (token: String) => {
  //   const reqUri = `
  //   https://graph.instagram.com/refresh_access_token
  //   ?grant_type=ig_refresh_token
  //   &access_token=${token}
  //   `;
  //   const response = await fetch(reqUri.replaceAll(" ", ""), {
  //     method: "GET",
  //     headers: { "Content-Type": "application/json" },
  //   });
  // };

  const fetchProfile = async () => {
    if (!token || !userId) return;
    try {
      setLoading(true);
      const res = await fetch(
        `https://graph.instagram.com/v22.0/${userId}?fields=user_id,username,name,biography,profile_picture_url&access_token=${token}`
      );
      const data = await res.json();
      setProfile(data);
    } catch (err) {
      setError('프로필 요청 실패');
    } finally {
      setLoading(false);
    }
  };

  const fetchMedia = async () => {
    if (!token || !userId) return;
    try {
      setLoading(true);
      const res = await fetch(
        `https://graph.instagram.com/v22.0/${userId}/media?fields=id,caption,media_type,media_url,permalink,timestamp,username&access_token=${token}`
      );
      const data = await res.json();
      setMedia(data.data);
    } catch (err) {
      setError('미디어 요청 실패');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = () => {
    window.location.href = instagramAuthUrl;
  };

  return (
    <div className="flex flex-col gap-[30px] justify-center items-center w-full min-h-[300px]">
      {error && <div className="text-red-500">오류: {error}</div>}
      {loading && <div className="text-blue-500">로딩 중...</div>}
      
      {!code && (
        <button
          onClick={handleLogin}
          className="px-4 py-2 border border-black rounded"
        >
          Instagram 로그인
        </button>
      )}
      
      <hr />
      
      {token && userId && (
        <>
          <button
            onClick={fetchProfile}
            className="px-4 py-2 border border-green-600"
          >
            프로필 가져오기
          </button>
          <button
            onClick={fetchMedia}
            className="px-4 py-2 border border-purple-600"
          >
            미디어 가져오기
          </button>
        </>
      )}

      <hr />
      
      {profile && (
        <div className="mt-4 border p-4 w-[400px]">
          <h3 className="font-semibold">📄 프로필 정보</h3>
          {profile.profile_picture_url && (
            <img
              src={profile.profile_picture_url}
              alt="profile"
              className="w-20 h-20 rounded-full mt-2"
            />
          )}
          <p>이름: {profile.name}</p>
          <p>아이디: {profile.username}</p>
          <p>소개: {profile.biography}</p>
        </div>
      )}

      {media && (
        <div className="mt-4 w-full max-w-[600px]">
          <h3 className="font-semibold mb-2">🖼 미디어 목록</h3>
          <ul className="grid grid-cols-3 gap-4">
            {media.map((item) => (
              <li key={item.id} className="border p-2">
                <img
                  src={item.media_url}
                  alt={item.caption}
                  className="w-full h-[300px] object-cover"
                />
                <p className="text-sm mt-1">{item.caption}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
      
    </div>
  );
}
