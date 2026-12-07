const { contextBridge, ipcRenderer } = require('electron');

const invoke = (channel, ...args) => ipcRenderer.invoke(channel, ...args);

contextBridge.exposeInMainWorld('electronAPI', {
  // Session / hosting
  hostSession: () => invoke('host-session'),
  stopSession: () => invoke('stop-session'),
  getSession: () => invoke('get-session'),
  on: (channel, cb) => {
    const valid = ['session-stopped'];
    if (valid.includes(channel)) {
      const subscription = (_event, ...args) => cb(...args);
      ipcRenderer.on(channel, subscription);
      return () => ipcRenderer.removeListener(channel, subscription);
    }
    return () => {};
  },
  // Database: campaigns
  dbCampaignsList: () => invoke('db:campaigns:list'),
  dbCampaignsGet: (id) => invoke('db:campaigns:get', id),
  dbCampaignsCreate: (name) => invoke('db:campaigns:create', { name }),
  dbCampaignsUpdate: (id, name) => invoke('db:campaigns:update', { id, name }),
  dbCampaignsDelete: (id) => invoke('db:campaigns:delete', id),
  // Database: characters
  dbCharactersList: (campaignId) => invoke('db:characters:list', campaignId),
  dbCharactersGet: (id) => invoke('db:characters:get', id),
  dbCharactersCreate: (campaignId, ownerId, data) =>
    invoke('db:characters:create', { campaignId, ownerId, data }),
  dbCharactersUpdate: (id, data) => invoke('db:characters:update', { id, data }),
  dbCharactersDelete: (id) => invoke('db:characters:delete', id),
  // Database: equipment
  dbEquipmentList: (characterId) => invoke('db:equipment:list', characterId),
  dbEquipmentCreate: (characterId, data) =>
    invoke('db:equipment:create', { characterId, data }),
  dbEquipmentUpdate: (id, data) => invoke('db:equipment:update', { id, data }),
  dbEquipmentDelete: (id) => invoke('db:equipment:delete', id),
  // Database: notes
  dbNotesList: (campaignId) => invoke('db:notes:list', campaignId),
  dbNotesCreate: (campaignId, title, content) =>
    invoke('db:notes:create', { campaignId, title, content }),
  dbNotesUpdate: (id, title, content) => invoke('db:notes:update', { id, title, content }),
  dbNotesDelete: (id) => invoke('db:notes:delete', id),
  // Database: sessions (save/load)
  dbSessionsList: (campaignId) => invoke('db:sessions:list', campaignId),
  dbSessionsCreate: (campaignId, name) => invoke('db:sessions:create', { campaignId, name }),
  dbSessionsSaveState: (sessionId, state) => invoke('db:sessions:save-state', { sessionId, state }),
  dbSessionsLoadState: (sessionId) => invoke('db:sessions:load-state', sessionId),
  dbSessionsDelete: (id) => invoke('db:sessions:delete', id),
});
