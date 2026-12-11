import { BoothApp } from "@/components/booth/BoothApp";

/** Try the photobooth while booth_open is off (admin login only): /screen/booth-test?team=2 */
export default function BoothTest() {
  return <BoothApp preview />;
}
