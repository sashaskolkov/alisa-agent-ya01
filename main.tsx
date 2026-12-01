import {createRoot} from "react-dom/client";
import Guide from "./app/guide-client";
import {profileOf} from "./lib/guest-types";
import "./app/globals.css";

const params=new URLSearchParams(location.search);
const id=params.get("task")||"";
createRoot(document.getElementById("root")!).render(
  <Guide initialProfile={profileOf(params.get("profile"))}
    initialTask={/^(?:main|[a-f0-9-]{36})$/i.test(id)?id:null}
    apiBase="https://alisa-agent-ya01.swiftmanatee32.chatgpt.site"/>
);
