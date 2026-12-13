/**
 * Jest setup shared by every test.
 *
 * AsyncStorage has no native store under Jest, and safe-area insets are
 * meaningless in a test renderer, so both use their official mocks.
 * Lucide icons are presentational and ship ESM; a plain View keeps tests
 * focused on the content they render beside.
 */

jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

jest.mock("react-native-safe-area-context", () => {
  const mock = jest.requireActual("react-native-safe-area-context/jest/mock");
  return mock.default ?? mock;
});

jest.mock("lucide-react-native", () => {
  const React = jest.requireActual<typeof import("react")>("react");
  const { View } = jest.requireActual<typeof import("react-native")>("react-native");

  const Icon = (props: Record<string, unknown>) => React.createElement(View, props);

  // Every icon is a plain View. A Proxy keeps the mock honest as new icons are
  // added without maintaining an export list here.
  return new Proxy(
    { __esModule: true },
    {
      get: (_target, property) => {
        if (property === "__esModule") return true;
        if (typeof property === "symbol") return undefined;
        return Icon;
      },
    },
  );
});
