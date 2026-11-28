window.DanceScoreOffline = (() => {
  const databaseName = "dancescore-offline";
  let databasePromise = null;

  function openDatabase() {
    if (databasePromise) return databasePromise;

    databasePromise = new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB is not available in this browser."));
        return;
      }

      const request = indexedDB.open(databaseName, 1);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains("submissions")) {
          const submissions = database.createObjectStore("submissions", { keyPath: "clientSubmissionId" });
          submissions.createIndex("status", "status", { unique: false });
          submissions.createIndex("roundId", "roundId", { unique: false });
        }
        if (!database.objectStoreNames.contains("cachedRounds")) {
          database.createObjectStore("cachedRounds", { keyPath: "roundId" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("Could not open IndexedDB."));
    });

    return databasePromise;
  }

  async function transaction(storeName, mode, operation) {
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = database.transaction(storeName, mode);
      const store = tx.objectStore(storeName);
      let result;

      try {
        result = operation(store);
      } catch (error) {
        reject(error);
        return;
      }

      tx.oncomplete = () => resolve(result && typeof result.result !== "undefined" ? result.result : result);
      tx.onerror = () => reject(tx.error || new Error("IndexedDB transaction failed."));
      tx.onabort = () => reject(tx.error || new Error("IndexedDB transaction was aborted."));
    });
  }

  async function putSubmission(submission) {
    await openDatabase();
    return new Promise(async (resolve, reject) => {
      try {
        const database = await openDatabase();
        const tx = database.transaction("submissions", "readwrite");
        const request = tx.objectStore("submissions").put(submission);
        request.onsuccess = () => resolve(submission);
        request.onerror = () => reject(request.error);
      } catch (error) {
        reject(error);
      }
    });
  }

  async function getPendingSubmissions() {
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = database.transaction("submissions", "readonly");
      const request = tx.objectStore("submissions").getAll();
      request.onsuccess = () => resolve(
        request.result.filter(submission => submission.status === "pending")
      );
      request.onerror = () => reject(request.error);
    });
  }

  async function updateSubmission(clientSubmissionId, changes) {
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = database.transaction("submissions", "readwrite");
      const store = tx.objectStore("submissions");
      const getRequest = store.get(clientSubmissionId);
      getRequest.onsuccess = () => {
        if (!getRequest.result) {
          reject(new Error("Offline submission was not found."));
          return;
        }
        store.put({ ...getRequest.result, ...changes, updatedAt: new Date().toISOString() });
        resolve();
      };
      getRequest.onerror = () => reject(getRequest.error);
    });
  }

  async function putCachedRound(round) {
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = database.transaction("cachedRounds", "readwrite");
      tx.objectStore("cachedRounds").put({
        ...round,
        cachedAt: new Date().toISOString()
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function getCachedRound(roundId) {
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
      const request = database
        .transaction("cachedRounds", "readonly")
        .objectStore("cachedRounds")
        .get(roundId);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  }

  async function deleteSubmission(clientSubmissionId) {
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = database.transaction("submissions", "readwrite");
      tx.objectStore("submissions").delete(clientSubmissionId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  return {
    putSubmission,
    getPendingSubmissions,
    updateSubmission,
    putCachedRound,
    getCachedRound,
    deleteSubmission
  };
})();
