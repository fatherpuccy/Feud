import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

// Simple notice shown on small screens. Acts like logging out then sending to landing.
export default function MobileNotice() {
  // Disabled: allow mobile users to continue into the app. Return null to avoid blocking UX.
  return null;
}
