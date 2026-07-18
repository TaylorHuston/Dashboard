import type { Preview } from "@storybook/react-vite";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import { initialize, mswLoader } from "msw-storybook-addon";
import "../src/styles.css";

initialize({ onUnhandledRequest: "error" });

const preview: Preview = {
  loaders: [mswLoader],
  parameters: {
    layout: "fullscreen",
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    a11y: {
      test: "error",
    },
  },
};

export default preview;
