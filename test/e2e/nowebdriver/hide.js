// Test harness only (never shipped): geckodriver makes navigator.webdriver true and no Firefox preference turns that
// off. A person's Firefox answers false, so this puts the ordinary answer back (the same thing the Chrome harness does
// with --disable-blink-features=AutomationControlled). Nothing else about the browser is changed.
try {
  Object.defineProperty(window.wrappedJSObject.Navigator.prototype, 'webdriver', {
    get: exportFunction(function webdriver() { return false; }, window), set: undefined, enumerable: true, configurable: true,
  });
} catch (e) { /* the page keeps what the browser said */ }
