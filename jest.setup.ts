/**
 * Jest setup shared by every test.
 *
 * AsyncStorage has no native store under Jest, and safe-area insets are
 * meaningless in a test renderer, so both use their official mocks.
 */

jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

jest.mock("react-native-safe-area-context", () => {
  const mock = jest.requireActual("react-native-safe-area-context/jest/mock");
  return mock.default ?? mock;
});
