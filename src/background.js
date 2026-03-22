chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') {
    chrome.storage.sync.set({
      mailDomain: '',
      enabledPatterns: ['simple', 'random', 'hashed', 'dated', 'yearly', 'fulldomain'],
      customEmails: [],
    });
  }
});
