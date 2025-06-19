import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import { FloatingButton } from "@/components/ui/floating-button";
import { useState, useEffect } from "react";

/**
 * ConnectMetaPage component
 * Allows users to connect their Meta account to enable Instagram posting
 */
export default function ConnectMetaPage() {
  const [location, setLocation] = useLocation();
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [attemptCount, setAttemptCount] = useState<number>(0);
  const [originId, setOriginId] = useState<string>('');
  const [getId, setGetId] = useState<string>('');
  const { t } = useTranslation("common");

  useEffect(() => {
    console.log(`
    instagram auth Url : ${import.meta.env.VITE_INSTAGRAM_AUTH_URL}\n
    client_id : ${import.meta.env.VITE_INSTAGRAM_CLIENT_ID}\n
    redirect_uri=${import.meta.env.VITE_INSTAGRAM_REDIRECT_URI}\n
    scope=${import.meta.env.VITE_INSTAGRAM_SCOPE}\n
    `);
    const codeParam = new URLSearchParams(window.location.search).get("code");
    if (codeParam && window.opener) {
      window.opener.postMessage({ type: "READY" }, window.location.origin);
    }

    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data.type === "DATA") {
        const { userId } = event.data.payload;
        console.log("ConnectMetaPage userId: ", userId);
        if (codeParam) handleConnectResult(codeParam, userId);
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  const handleConnectResult = async (codeParam: string, userId: any) => {
    if (window.opener) {
      setIsConnecting(true);
      try {
        const response = await fetch(
          `/api/instagram-token?code=${codeParam}&userId=${userId}`,
        );
        if (!response.ok)
          throw new Error(`Failed response: ${response.status}`);
        const result = await response.json();
        if (!result.success)
          throw new Error(`Failed result: ${result.error}`);
        const messageData = {
          type: "RESULT",
          payload: { data: result.accountData },
        };
        //임시
        setAttemptCount(result.attemptCount);
        setOriginId(result.originId);
        setGetId(result.getId);
        
        const windowOrigin = window.location.origin;
        window.opener.postMessage(messageData, windowOrigin);
        window.close();
      } catch (error) {
        console.error("Error during new Instagram connection flow:", error);
      }
    }
  };

  const handleConnectAccount = () => {
    const oauthUrl = `${import.meta.env.VITE_INSTAGRAM_AUTH_URL}
    ?client_id=${import.meta.env.VITE_INSTAGRAM_CLIENT_ID}
    &redirect_uri=${import.meta.env.VITE_INSTAGRAM_REDIRECT_URI}
    &response_type=code
    &scope=${import.meta.env.VITE_INSTAGRAM_SCOPE}`;
    const linkUrl = oauthUrl.replaceAll(" ", "");
    window.location.href = linkUrl;
  };

  if(isConnecting) {
    return(
      <div className='flex flex-col justify-center items-center w-[800px] h-[600px] border-2'>
        <section className="border-gray-100 h-40 w-40 animate-spin rounded-full border-8 border-t-[#E85BAA]" />
        <section className='text-center font-bold text-[20px] mt-[30px] animate-pulse'>connecting...</section>
        <section className='flex flex-col w-[80%] pt-[50px]'>
          <div className='text-center h-[30px] font-bold'>Instagram 로부터 받은 ID</div>
          <div className='text-center h-[30px] mb-[30px]'>{getId}</div>
          <div className='text-center h-[30px] font-bold'>실제 ID</div>
          <div className='text-center h-[30px] mb-[30px]'>{originId}</div>
          <div className='text-center h-[30px] font-bold'>시도 횟수</div>
          <div className='text-center h-[30px] mb-[30px]'>{attemptCount}</div>
        </section>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-gray-50 flex flex-col">
      <main className="flex-1 flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full mx-auto text-center">
          <h1 className="text-2xl md:text-3xl font-bold mb-6 bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
            {t(
              "connectMeta.title",
              "To post on Instagram, please link your Meta account.",
            )}
          </h1>

          <div className="mb-10 flex justify-center">
            <img
              src="/assets/meta-link.svg"
              alt="Connect Meta and Instagram"
              className="w-full max-w-xs h-auto"
            />
          </div>

          <Button
            onClick={handleConnectAccount}
            className="bg-gradient-to-r from-pink-500 to-purple-500 text-sm md:text-base h-11 w-full max-w-xs"
          >
            {t("connectMeta.connectButton", "Connect Account")}
          </Button>

          <p className="mt-6 text-gray-500 text-sm">
            {t(
              "connectMeta.privacyNote",
              "We only request permissions needed to post content on your behalf.",
            )}
          </p>
        </div>
      </main>
      <FloatingButton />
    </div>
  );
}
