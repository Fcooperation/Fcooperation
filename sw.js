
/* =========================
   FSTUDY SERVICE WORKER
========================= */

self.addEventListener("install", event => {
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim());
});

/* Receive push notifications from a backend later */

self.addEventListener("push", event => {
  let data = {};

  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {
      title: "FStudy",
      body: event.data ? event.data.text() : "You have an update."
    };
  }

  const title = data.title || "FStudy";

  const options = {
    body: data.body || "Your FAI update is ready.",
    icon: "/favicon.ico",
    badge: "/favicon.ico",
    tag: data.tag || "fstudy-fai",
    renotify: true,
    data: {
      url: data.url || "/study"
    }
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

/* Open FStudy when notification is tapped */

self.addEventListener("notificationclick", event => {
  event.notification.close();

  const target = event.notification.data?.url || "/study";

  event.waitUntil(
    self.clients.matchAll({
      type: "window",
      includeUncontrolled: true
    }).then(clients => {
      for (const client of clients) {
        if ("focus" in client) {
          client.navigate(target);
          return client.focus();
        }
      }

      return self.clients.openWindow(target);
    })
  );
});
