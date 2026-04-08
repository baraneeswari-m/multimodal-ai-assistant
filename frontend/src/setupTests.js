import '@testing-library/jest-dom';

jest.mock('@tensorflow/tfjs', () => ({
  ready: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('@tensorflow-models/mobilenet', () => ({
  load: jest.fn().mockResolvedValue({
    classify: jest.fn().mockResolvedValue([
      { className: 'demo object', probability: 0.99 },
    ]),
  }),
}));

Object.defineProperty(window, 'speechSynthesis', {
  writable: true,
  value: {
    speak: jest.fn(),
    cancel: jest.fn(),
  },
});

window.SpeechSynthesisUtterance = function SpeechSynthesisUtterance(text) {
  this.text = text;
  this.lang = 'en-US';
  this.rate = 1;
};
