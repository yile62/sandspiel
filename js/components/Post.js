import React, { useState } from "react";
import { Link } from "react-router-dom";
import HyperText from "./hypertext.js";
import classnames from "classnames";
import { ago, storageUrl } from "./browse";
import { functions } from "../api.js";

export function Post({
  submission,
  voteFromBrowse,
  browseVotes,
  report,
  checkVotes,
  redundent_parent_id,
  redundent_child_id,
}) {
  let [nextPost, setNextPost] = useState(null);
  let [childrenPosts, setChildrenPosts] = useState(null);
  // 旧作品可能没有标题，仍可查看图片和衍生作品。
  const title =
    typeof submission.data.title === "string" ? submission.data.title : "";
  let displayTime = new Date(submission.data.timestamp).toLocaleDateString("zh-CN");
  let msAgo =
    new Date().getTime() - new Date(submission.data.timestamp).getTime();

  if (msAgo < 24 * 60 * 60 * 1000) {
    displayTime = ago.format(submission.data.timestamp, "zh_CN");
  }

  function fetchParent() {
    fetch(
      functions._url(`api/creations/${submission.data.parent_id.slice(0, 20)}`),
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (typeof data?.id !== "string") return;
        // detail endpoint returns the 32-char data_id; list posts use the 20-char public id
        const id = data.id.slice(0, 20);
        setNextPost({ id, data });
        if (checkVotes) checkVotes([id]);
      })
      .catch((e) => console.error(e));
  }

  function fetchChildren() {
    fetch(functions._url(`api/creations?parent=${submission.data.id}`), {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!Array.isArray(data)) return;
        const children = data.filter(
          (item) => validPost(item) && item.id !== redundent_child_id
        );
        setChildrenPosts(children);
        if (checkVotes) checkVotes(children.map(({ id }) => id));
      })
      .catch((e) => console.error(e));
  }

  const hasParent =
    typeof submission.data.parent_id === "string" && submission.data.parent_id;
  // browseVotes[id] is `true` for posts liked before this session, or the
  // updated score for posts liked during it.
  const vote = browseVotes[submission.id];
  const liked = Boolean(vote);
  const score = typeof vote === "number" ? vote : submission.data.score;
  return (
    <div className="thread">
      {nextPost && (
        <Post
          submission={nextPost}
          voteFromBrowse={voteFromBrowse}
          browseVotes={browseVotes}
          report={report}
          checkVotes={checkVotes}
          redundent_child_id={submission.id}
        />
      )}
      <div
        key={submission.id}
        className={classnames("submission", {
          expandedTop: nextPost,
          expandedBottom: childrenPosts,
        })}
      >
        <Link
          className="img-link"
          to={{
            pathname: "/",
            hash: `#${submission.id.slice(0, 20)}`,
          }}
        >
          <img
            src={`${storageUrl}${submission.data.id}.png?alt=media`}
            alt={title || "查看作品"}
          />
        </Link>
        <div style={{ width: "50%" }}>
          {hasParent && !redundent_parent_id && (
            <button
              title="查看原作"
              className={classnames("parent", { active: nextPost })}
              onClick={fetchParent}
            >
              ↑
            </button>
          )}

          <h3
            style={{
              flexGrow: 1,
              wordWrap: "break-word",
              fontSize: title.length > 130 ? " 1.0em" : "1.1em",
              //   marginTop: hasParent ? 35 : 0,
            }}
          >
            {hasParent && <span className="blocker" />}
            <HyperText text={title} />
          </h3>
          <span className="bottom-row">
            <span>{displayTime} </span>

            <button
              className={classnames("heart", { liked })}
              title={liked ? "已点赞" : "点赞"}
              onClick={() => voteFromBrowse(submission)}
            >
              {score}
              {liked ? "🖤" : "♡"}
            </button>
          </span>

          <button
            className="report"
            title="举报"
            onClick={() => report(submission.id)}
          >
            !
          </button>
          {submission.data.children > (redundent_child_id ? 1 : 0) && (
            <button
              className={classnames("children", { active: childrenPosts })}
              title="查看衍生作品"
              onClick={fetchChildren}
            >
              {submission.data.children}↓
            </button>
          )}
        </div>
      </div>

      {childrenPosts &&
        childrenPosts.map((childData) => (
          <Post
            key={childData.id}
            submission={childData}
            voteFromBrowse={voteFromBrowse}
            browseVotes={browseVotes}
            report={report}
            checkVotes={checkVotes}
            redundent_parent_id={submission.id}
          />
        ))}
    </div>
  );
}

// 列表和衍生作品都依赖公开编号及图片编号，单条记录缺失时跳过它。
export function validPost(item) {
  return (
    typeof item?.id === "string" &&
    item.id.length > 0 &&
    typeof item.data?.id === "string" &&
    item.data.id.length > 0
  );
}
