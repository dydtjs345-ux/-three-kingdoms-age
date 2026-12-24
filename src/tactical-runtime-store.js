// A single versioned store also serves direct test/API import aliases. The battle
// checkpoint remains the serialization boundary; no second combat world is made.
export const tacticalRuntime = new WeakMap();
