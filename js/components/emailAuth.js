import React, { useEffect, useRef } from "react";
import FirebaseAuth from "react-firebaseui/FirebaseAuth";

const labels = new Map([
  ["Sign in with email", "使用邮箱登录"],
  ["Email", "邮箱"],
  ["Next", "下一步"],
  ["Back", "返回"],
  ["Cancel", "取消"],
  ["Resend", "重新发送"],
  ["Sign In", "登录"],
  ["Enter your email address to continue", "请输入邮箱地址。"],
  ["That email address isn't correct", "请检查邮箱格式。"],
  ["Sign-in email sent", "登录邮件已发送"],
  [
    "A sign-in email with additional instructions was sent to",
    "登录邮件已发送至 ",
  ],
  [". Check your email to complete sign-in.", "，请打开邮件完成登录。"],
  ["Trouble getting email?", "没有收到邮件？"],
  ["Try these common fixes:", "请依次检查以下项目。"],
  [
    "Check if the email was marked as spam or filtered.",
    "检查垃圾邮件和过滤规则。",
  ],
  ["Check your internet connection.", "检查网络连接。"],
  ["Check that you did not misspell your email.", "确认邮箱地址拼写正确。"],
  [
    "Check that your inbox space is not running out or other inbox settings related issues.",
    "检查收件箱容量和设置。",
  ],
]);

export default function EmailAuth(props) {
  const container = useRef(null);
  useEffect(() => {
    // FirebaseUI 会自行替换表单，只翻译控件文字，不改输入值或登录流程。
    const root = container.current;
    const translate = () => {
      const text = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (text.nextNode()) {
        const label = labels.get(text.currentNode.data.trim());
        if (label) text.currentNode.data = label;
      }
    };
    const observer = new MutationObserver(translate);
    observer.observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    translate();
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={container}>
      <FirebaseAuth {...props} />
    </div>
  );
}
