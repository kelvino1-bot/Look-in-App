// LOOK-IN SOCIAL MEDIA APPLICATION

const get = key => JSON.parse(localStorage.getItem(key) || "[]");
const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));

let currentUser = null;
let adminMode = false;
let latestCode = "";

// Demo admin account
const ADMIN_USER = "lookinadmin";
const ADMIN_PASS = "LookInAdmin2026";

// Initial registration code
if (!localStorage.getItem("lookinCodes")) {
  save("lookinCodes", ["LOOKIN2026"]);
}

function showLogin() {
  loginForm.hidden = false;
  signupForm.hidden = true;
  adminForm.hidden = true;
}

function showSignup() {
  loginForm.hidden = true;
  signupForm.hidden = false;
  adminForm.hidden = true;
}

function showAdmin() {
  loginForm.hidden = true;
  signupForm.hidden = true;
  adminForm.hidden = false;
}

function signup() {
  let name = signupName.value.trim();
  let contact = signupUser.value.trim().toLowerCase();
  let password = signupPass.value;
  let code = signupCode.value.trim();

  if (!name || !contact || !password || !code) {
    return alert("Please fill in all fields.");
  }

  if (password.length < 6) {
    return alert("Password must contain at least 6 characters.");
  }

  let users = get("lookinUsers");

  if (users.some(u => u.contact === contact)) {
    return alert("This account already exists.");
  }

  let codes = get("lookinCodes");

  if (!codes.includes(code)) {
    return alert("Invalid registration code.");
  }

  codes = codes.filter(c => c !== code);
  save("lookinCodes", codes);

  let user = {
    id: Date.now().toString(),
    name,
    contact,
    password,
    bio: "",
    location: "",
    photo: "https://placehold.co/120",
    friends: [],
    banned: false
  };

  users.push(user);
  save("lookinUsers", users);

  save("lookinNotices", [
    {
      to: contact,
      text: "Welcome to Look-In! Your account is ready.",
      time: new Date().toLocaleString()
    },
    ...get("lookinNotices")
  ]);

  alert("Welcome to Look-In, " + name + "!");
  loginUser.value = contact;
  loginPass.value = "";
  showLogin();
}

function login() {
  let contact = loginUser.value.trim().toLowerCase();
  let password = loginPass.value;

  let user = get("lookinUsers").find(
    u => u.contact === contact && u.password === password
  );

  if (!user) {
    return alert("Incorrect email/phone or password.");
  }

  if (user.banned) {
    return alert("This account has been banned by the administrator.");
  }

  currentUser = user;
  adminMode = false;
  openApp();
}

function adminLogin() {
  if (
    adminName.value === ADMIN_USER &&
    adminPass.value === ADMIN_PASS
  ) {
    currentUser = null;
    adminMode = true;
    openApp();
  } else {
    alert("Incorrect admin details.");
  }
}

function openApp() {
  auth.hidden = true;
  app.hidden = false;

  adminNav.hidden = !adminMode;

  if (adminMode) {
    page("admin");
  } else {
    page("home");
    updateProfile();
    showFeed();
    updateNotificationCount();
  }
}

function logout() {
  currentUser = null;
  adminMode = false;
  app.hidden = true;
  auth.hidden = false;
  showLogin();
}

function page(name) {
  document.querySelectorAll(".page").forEach(p => {
    p.hidden = true;
  });

  document.getElementById(name).hidden = false;

  if (name === "home") showFeed();
  if (name === "explore") showVideos();
  if (name === "friends") showPeople();
  if (name === "chat") showMessages();
  if (name === "notifications") showNotifications();
  if (name === "profile") updateProfile();
  if (name === "admin" && adminMode) showAdminUsers();
}

// PROFILE

function updateProfile() {
  if (!currentUser) return;

  let user = get("lookinUsers").find(
    u => u.contact === currentUser.contact
  );

  if (!user) return;

  currentUser = user;

  myPhoto.src = user.photo;
  myName.textContent = user.name;
  myBio.textContent = user.bio || "Welcome to my Look-In profile!";
  myContact.textContent = user.contact;

  editName.value = user.name;
  editBio.value = user.bio;
  editLocation.value = user.location;
}

function saveProfile() {
  let users = get("lookinUsers");

  let user = users.find(u => u.contact === currentUser.contact);

  user.name = editName.value.trim() || user.name;
  user.bio = editBio.value.trim();
  user.location = editLocation.value.trim();

  let file = photoFile.files[0];

  function finish() {
    save("lookinUsers", users);
    currentUser = user;
    updateProfile();
    alert("Profile updated!");
  }

  if (file) {
    if (!file.type.startsWith("image/")) {
      return alert("Please select an image.");
    }

    if (file.size > 2 * 1024 * 1024) {
      return alert("Choose an image smaller than 2MB.");
    }

    let reader = new FileReader();

    reader.onload = () => {
      user.photo = reader.result;
      finish();
    };

    reader.readAsDataURL(file);
  } else {
    finish();
  }
}

// POSTS

function createPost() {
  let text = postText.value.trim();
  let image = postImage.value.trim();

  if (!text && !image) {
    return alert("Write something before posting.");
  }

  if (image && !validMediaURL(image)) {
    return alert("Please enter a valid image URL.");
  }

  let posts = get("lookinPosts");

  posts.unshift({
    id: Date.now(),
    owner: currentUser.contact,
    name: currentUser.name,
    text,
    image,
    likes: [],
    time: new Date().toLocaleString()
  });

  save("lookinPosts", posts);

  postText.value = "";
  postImage.value = "";

  showFeed();
}

function showFeed() {
  let posts = get("lookinPosts");

  feed.innerHTML = "";

  posts.forEach(post => {
    let div = document.createElement("div");
    div.className = "post";

    let title = document.createElement("h3");
    title.textContent = post.name;

    let content = document.createElement("p");
    content.textContent = post.text;

    let time = document.createElement("small");
    time.textContent = post.time;

    div.append(title, content);

    if (post.image) {
      let img = document.createElement("img");
      img.src = post.image;
      img.alt = "Post image";
      div.appendChild(img);
    }

    div.appendChild(time);

    let like = document.createElement("button");
    like.textContent =
      "❤️ Like (" + post.likes.length + ")";

    like.onclick = () => likePost(post.id);

    div.appendChild(like);
    feed.appendChild(div);
  });
}

function likePost(id) {
  let posts = get("lookinPosts");
  let post = posts.find(p => p.id === id);

  if (!post || post.likes.includes(currentUser.contact)) return;

  post.likes.push(currentUser.contact);
  save("lookinPosts", posts);

  if (post.owner !== currentUser.contact) {
    notify(post.owner, currentUser.name + " liked your post.");
  }

  showFeed();
}

// VIDEO EXPLORER

function validMediaURL(value) {
  try {
    let url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function addVideo() {
  let url = videoURL.value.trim();

  if (!validMediaURL(url)) {
    return alert("Enter a valid video URL.");
  }

  get("lookinVideos");

  let videos = get("lookinVideos");

  videos.unshift({
    owner: currentUser.contact,
    name: currentUser.name,
    url,
    likes: []
  });

  save("lookinVideos", videos);

  videoURL.value = "";
  showVideos();
}

function showVideos() {
  let videos = get("lookinVideos");
  videosElement();

  function videosElement() {
    const container = document.getElementById("videos");
    container.innerHTML = "";

    videos.forEach((video, index) => {
      let div = document.createElement("div");
      div.className = "card";

      let name = document.createElement("h3");
      name.textContent = video.name;

      let link = document.createElement("a");
      link.href = video.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Watch video";

      let like = document.createElement("button");
      like.textContent = "❤️ Like (" + video.likes.length + ")";

      like.onclick = () => {
        if (video.likes.includes(currentUser.contact)) return;

        video.likes.push(currentUser.contact);
        save("lookinVideos", videos);

        if (video.owner !== currentUser.contact) {
          notify(video.owner, currentUser.name + " liked your video.");
        }

        showVideos();
      };

      div.append(name, link, like);
      container.appendChild(div);
    });
  }
}

// FRIENDS

function showPeople() {
  if (!currentUser) return;

  let search = friendSearch.value.toLowerCase();

  let users = get("lookinUsers").filter(u =>
    u.contact !== currentUser.contact &&
    !u.banned &&
    u.name.toLowerCase().includes(search)
  );

  people.innerHTML = "";

  users.forEach(user => {
    let div = document.createElement("div");
    div.className = "person";

    let name = document.createElement("h3");
    name.textContent = user.name;

    let button = document.createElement("button");
    button.textContent = currentUser.friends.includes(user.contact)
      ? "Friends"
      : "Add Friend";

    button.disabled = currentUser.friends.includes(user.contact);

    button.onclick = () => addFriend(user.contact);

    div.append(name, button);
    people.appendChild(div);
  });
}

function addFriend(contact) {
  let users = get("lookinUsers");

  let me = users.find(u => u.contact === currentUser.contact);
  let other = users.find(u => u.contact === contact);

  if (!other || other.banned) return;

  if (!me.friends.includes(contact)) {
    me.friends.push(contact);
    other.friends.push(me.contact);

    save("lookinUsers", users);

    currentUser = me;

    notify(contact, me.name + " added you as a friend.");

    showPeople();
    alert("Friend added!");
  }
}

// CHAT

function showMessages() {
  let contact = chatTo.value.trim().toLowerCase();
  let messages = get("lookinMessages").filter(m =>
    (m.from === currentUser.contact && m.to === contact) ||
    (m.to === currentUser.contact && m.from === contact)
  );

  const box = document.getElementById("messages");
  box.innerHTML = "";

  messages.forEach(m => {
    let div = document.createElement("div");
    div.className = "message";

    let p = document.createElement("p");
    p.textContent = m.from + ": " + m.text;

    div.appendChild(p);
    box.appendChild(div);
  });
}

function sendMessage() {
  let to = chatTo.value.trim().toLowerCase();
  let message = messageText.value.trim();

  if (!to || !message) {
    return alert("Enter a recipient and message.");
  }

  let recipient = get("lookinUsers").find(
    u => u.contact === to && !u.banned
  );

  if (!recipient) {
    return alert("User not found.");
  }

  let messages = get("lookinMessages");

  messages.push({
    from: currentUser.contact,
    to,
    text: message,
    time: Date.now()
  });

  save("lookinMessages", messages);

  notify(to, "You received a new message from " + currentUser.name);

  messageText.value = "";
  showMessages();
}

// NOTIFICATIONS

function notify(to, text) {
  let notices = get("lookinNotices");

  notices.unshift({
    to,
    text,
    time: new Date().toLocaleString()
  });

  save("lookinNotices", notices);
  updateNotificationCount();
}

function updateNotificationCount() {
  let notices = get("lookinNotices").filter(
    n => n.to === currentUser.contact
  );

  notificationCount.textContent = notices.length;
}

function showNotifications() {
  let notices = get("lookinNotices").filter(
    n => n.to === currentUser.contact
  );

  noticeList.innerHTML = "";

  notices.forEach(n => {
    let div = document.createElement("div");
    div.className = "notice";

    let message = document.createElement("p");
    message.textContent = n.text;

    let time = document.createElement("small");
    time.textContent = n.time;

    div.append(message, time);
    noticeList.appendChild(div);
  });
}

// ADMIN DASHBOARD

function generateCode() {
  if (!adminMode) return;

  latestCode = "LOOKIN-" +
    Math.random().toString(36).substring(2, 10).toUpperCase();

  let codes = get("lookinCodes");
  codes.push(latestCode);

  save("lookinCodes", codes);

  newCode.textContent = "Your new code: " + latestCode;
}

function copyCode() {
  if (!latestCode) return alert("Generate a code first.");

  navigator.clipboard.writeText(latestCode)
    .then(() => alert("Code copied!"))
    .catch(() => alert("Copy failed. Select and copy the code manually."));
}

function showAdminUsers() {
  if (!adminMode) return;

  let users = get("lookinUsers");

  userList.innerHTML = "";

  users.forEach(user => {
    let div = document.createElement("div");
    div.className = "person";

    let name = document.createElement("h3");
    name.textContent = user.name;

    let contact = document.createElement("p");
    contact.textContent = user.contact;

    let status = document.createElement("p");
    status.textContent = user.banned ? "BANNED" : "ACTIVE";

    let button = document.createElement("button");

    button.textContent = user.banned ? "Unban Account" : "Ban Account";

    button.onclick = () => {
      let allUsers = get("lookinUsers");
      let target = allUsers.find(u => u.id === user.id);

      target.banned = !target.banned;

      save("lookinUsers", allUsers);

      showAdminUsers();
    };

    div.append(name, contact, status, button);
    userList.appendChild(div);
  });
}
