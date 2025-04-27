import { Button } from "@/components/ui/button";

const FEEDBACK_FORM_URL = "https://forms.gle/ZW24ynatV6HTpGKP9";

// Import the GIF directly
import floatingMonkeyGif from "../../assets/floating-monkey.gif";

export function FloatingButton() {
  const handleClick = () => {
    window.open(FEEDBACK_FORM_URL, '_blank');
  };

  return (
    <Button
      className="fixed bottom-6 right-6 w-[70px] h-[70px] rounded-full p-0 overflow-hidden shadow-lg hover:shadow-xl transition-shadow z-50"
      onClick={handleClick}
      style={{
        background: '#00A67E', // Green background color
        border: 'none',
      }}
    >
      <div className="w-full h-full flex items-center justify-center">
        <img 
          src={floatingMonkeyGif}
          alt="Feedback Button"
          className="w-full h-full object-cover"
        />
      </div>
    </Button>
  );
}