import { useEffect } from "react";

export default function AvatarEyes() {
  useEffect(() => {
    const eyes = document.querySelectorAll(".eye");
    if (eyes.length === 0) return;

    const moveEyes = (e) => {
      eyes.forEach((eye) => {
        const rect = eye.getBoundingClientRect();
        const eyeX = rect.left + rect.width / 2;
        const eyeY = rect.top + rect.height / 2;
        const radian = Math.atan2(e.pageX - eyeX, e.pageY - eyeY);
        const rotation = radian * (180 / Math.PI) * -1 + 270;
        eye.style.transform = `rotate(${rotation}deg)`;
        eye.style.transformOrigin = "center center";
      });
    };

    document.addEventListener("mousemove", moveEyes);
    return () => document.removeEventListener("mousemove", moveEyes);
  }, []);

  return null;
}
