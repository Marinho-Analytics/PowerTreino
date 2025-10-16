import { useNavigate } from "react-router-dom";
import logoIcon from "@/assets/logo-icon.png";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  clickable?: boolean;
}

const Logo = ({ size = "md", showText = true, clickable = true }: LogoProps) => {
  const navigate = useNavigate();
  
  const sizes = {
    sm: "h-8 w-8",
    md: "h-10 w-10",
    lg: "h-16 w-16",
  };

  const textSizes = {
    sm: "text-xl",
    md: "text-2xl",
    lg: "text-3xl",
  };

  const handleClick = () => {
    if (clickable) {
      navigate("/");
    }
  };

  return (
    <div 
      className={`flex items-center gap-3 ${clickable ? "cursor-pointer hover:opacity-80 transition-opacity" : ""}`}
      onClick={handleClick}
    >
      <img src={logoIcon} alt="PowerTreino" className={sizes[size]} />
      {showText && (
        <span className={`${textSizes[size]} font-bold flex items-center`}>
          <span className="text-foreground">Power</span>
          <span className="text-primary">Treino</span>
        </span>
      )}
    </div>
  );
};

export default Logo;
