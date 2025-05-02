import { Button } from "@/components/ui/button";

const FEEDBACK_FORM_URL = "https://forms.gle/ZW24ynatV6HTpGKP9";

import floatingMonkeyGif from "../../assets/floating-monkey.gif";

export function FloatingButton() {
  const handleClick = () => {
    window.open(FEEDBACK_FORM_URL, "_blank");
  };

  return (
    <Button
      variant={undefined}
      size={undefined}
      className="fixed bottom-6 right-6 w-[60px] h-[60px] rounded-full p-0 overflow-hidden z-50 border-none"
      onClick={handleClick}
    >
      <div className="w-full h-full flex items-center justify-center">
        <img
          src={floatingMonkeyGif}
          alt="Feedback Button"
          className="w-full h-full object-cover scale-110"
        />
      </div>
    </Button>
  );
}
