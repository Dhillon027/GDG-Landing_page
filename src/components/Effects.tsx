"use client";

import { useEffect } from "react";
import { effectsScript } from "@/lib/client-scripts";
import { fluidScript } from "@/lib/fluid-script";

/**
 * Starts the page effects (theme toggle, scroll reveal, tilt, spotlight) once React has
 * hydrated. Running them earlier would change classes/styles React is about to hydrate.
 */
export function Effects() {
  useEffect(() => {
    new Function(effectsScript)();
    new Function(fluidScript)();
  }, []);
  return null;
}
