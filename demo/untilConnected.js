/**
 * Tries a download again for as long as the connection is lost: after pauses that keep doubling, and
 * as soon as the browser is back online. `download` is told whether it is being tried again.
 */
export async function untilConnected(download) {
  for (let pause = 1000; ; pause *= 2) {
    try {
      return await download(pause > 1000);
    } catch (error) {
      if (error.name !== 'TypeError') throw error; // Only a download without an answer is a TypeError.
    }
    await new Promise(resolve => {
      setTimeout(resolve, pause);
      addEventListener('online', resolve, { once: true });
    });
  }
}
