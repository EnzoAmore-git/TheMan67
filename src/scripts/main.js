import { initNavigation } from "./navigation.js";
import { initGallery } from "./gallery.js";
import { initMotion } from "./motion.js";
import { initAnalytics } from "./analytics.js";
import { initBooking } from "./booking.js";
initNavigation();
initGallery();
initBooking();
initMotion();
if ("requestIdleCallback" in window)
  requestIdleCallback(initAnalytics, { timeout: 4000 });
else setTimeout(initAnalytics, 2000);
