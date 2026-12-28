import React from "react";
import { NavLink, withRouter } from "react-router-dom";

import timeago from "timeago.js";

import { functions } from "../api.js";
import SignInScreen from "./signin.js";
import { Post, validPost } from "./Post";
import { fetchVotedIds } from "../votes.js";

export const ago = timeago();

export let storageUrl =
  "https://firebasestorage.googleapis.com/v0/b/sandtable-8d0f7.appspot.com/o/creations%2F";

class Submissions extends React.Component {
  shouldComponentUpdate(nextProps) {
    let { submissions, browseVotes } = this.props;
    return (
      nextProps.submissions !== submissions ||
      nextProps.browseVotes !== browseVotes
    );
  }
  render() {
    let { submissions, voteFromBrowse, browseVotes, report, checkVotes } =
      this.props;

    if (submissions === null) {
      return <div style={{ height: "90vh" }}>正在加载作品…</div>;
    }
    if (!Array.isArray(submissions)) {
      return (
        <div style={{ height: "90vh" }}>
          作品加载失败，请稍后重试。
        </div>
      );
    }
    if (submissions.length == 0) {
      return <div style={{ height: "90vh" }}>未找到相关作品</div>;
    }

    return (
      <div className="submissions">
        {submissions.map((submission) => {
          return (
            <Post
              key={submission.id}
              submission={submission}
              voteFromBrowse={voteFromBrowse}
              browseVotes={browseVotes}
              report={report}
              checkVotes={checkVotes}
            />
          );
        })}
      </div>
    );
  }
}

class Browse extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      paused: false,
      submitting: false,
      dataURL: {},
      submissions: null,
      browseVotes: {},
      search: "",
    };
    this.loadRequestId = 0;
  }
  componentWillMount() {
    this.loadSubmissions();
  }
  componentDidMount() {
    // auth resolves asynchronously after page load; once we know who the user
    // is, mark the posts they've already liked.
    this.unregisterAuthObserver = firebase.auth().onAuthStateChanged((user) => {
      // 列表会在切换账号时继续显示，先清掉上个账号的点赞。
      this.setState({ browseVotes: {} });
      if (user && Array.isArray(this.state.submissions)) {
        this.checkVotes(this.state.submissions.map((s) => s.id));
      }
    });
  }
  componentWillUnmount() {
    this.loadRequestId++;
    if (this.unregisterAuthObserver) {
      this.unregisterAuthObserver();
    }
  }
  componentDidUpdate(prevProps) {
    if (
      prevProps.location.pathname != this.props.location.pathname ||
      prevProps.location.search != this.props.location.search
    ) {
      this.loadSubmissions();
    }
  }
  togglePause() {
    window.paused = !this.state.paused;
    this.setState({ paused: !this.state.paused });
  }

  setSize(event, size) {
    event.preventDefault();
    this.setState({
      size,
    });
  }

  loadSubmissions() {
    let { location } = this.props;
    if (location.search.startsWith("?title=")) {
      // to load deep urls with a search query.
      let search = location.search.slice(7);
      try {
        search = decodeURIComponent(search);
      } catch (e) {
        // leave as-is if malformed
      }
      this.setState({ search });
    }
    let param = "";

    if (location.pathname.startsWith("/browse/top/")) {
      param = "?q=score";
    }
    if (location.pathname.startsWith("/browse/top/day")) {
      param = "?q=score&d=1";
    }
    if (location.pathname.startsWith("/browse/top/week")) {
      param = "?q=score&d=7";
    }
    if (location.pathname.startsWith("/browse/top/month")) {
      param = "?q=score&d=30";
    }
    if (location.pathname.startsWith("/browse/search/")) {
      param = location.search;
    }

    const requestId = ++this.loadRequestId;
    this.setState({ submissions: null });
    fetch(functions._url("api/creations") + param, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((response) => {
        // ignore responses from requests that have since been superseded
        if (requestId !== this.loadRequestId) return;
        if (!Array.isArray(response)) throw new Error("invalid submissions");
        const submissions = response.filter(validPost);
        this.setState({ submissions });
        this.checkVotes(submissions.map((s) => s.id));
      })
      .catch((error) => {
        if (requestId !== this.loadRequestId) return;
        this.setState({ submissions: false });
        console.error("Error:", error);
      });
  }

  // Marks any of the given ids that the current user has already liked.
  checkVotes(ids) {
    const { currentUser } = firebase.auth();
    fetchVotedIds(ids).then((voted) => {
      if (voted.size === 0 || firebase.auth().currentUser !== currentUser)
        return;
      this.setState(({ browseVotes }) => {
        const next = { ...browseVotes };
        voted.forEach((id) => {
          if (next[id] === undefined) next[id] = true;
        });
        return { browseVotes: next };
      });
    });
  }

  voteFromBrowse(submission) {
    // creations/:id/vote
    const { currentUser } = firebase.auth();
    if (!currentUser) {
      window.alert("请先登录再点赞。");
      return;
    }
    if (!currentUser.emailVerified) {
      window.alert(`请先验证邮箱 ${currentUser.email} 再点赞。`);
      return;
    }
    if (this.state.browseVotes[submission.id]) {
      return;
    }
    this.setState(({ browseVotes }) => ({
      browseVotes: {
        ...browseVotes,
        [submission.id]: submission.data.score + 1,
      },
    }));
    currentUser
      .getIdToken()
      .then((token) =>
        fetch(functions._url(`api/creations/${submission.id}/vote`), {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token,
          },
        })
      )
      .then((res) => {
        // 已验证邮箱的用户重复点赞时，保留已赞状态，不再递增分数。
        if (res.status === 301) return null;
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (firebase.auth().currentUser !== currentUser) return;
        this.setState(({ browseVotes }) => ({
          browseVotes: { ...browseVotes, [submission.id]: data?.score ?? true },
        }));
      })
      .catch((e) => {
        console.error(e);
        // 只撤回失败的那一项，保留并行操作中已经成功的点赞。
        if (firebase.auth().currentUser !== currentUser) return;
        this.setState(({ browseVotes }) => {
          const next = { ...browseVotes };
          delete next[submission.id];
          return { browseVotes: next };
        });
      });
  }
  async report(id) {
    const { currentUser } = firebase.auth();
    if (!currentUser) {
      window.alert("请先登录再举报作品。");
      return;
    }
    try {
      const token = await currentUser.getIdToken();
      const res = await fetch(functions._url(`api/creations/${id}/report`), {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
      });
      // 重复举报和频率限制返回的是状态码，没有 JSON 正文。
      if (res.status === 301) window.alert("已经举报过这幅作品。");
      else if (res.status === 302) window.alert("举报过于频繁，请稍后再试。");
      else if (!res.ok) throw new Error(`HTTP ${res.status}`);
      else window.alert("举报已提交。");
    } catch {
      window.alert("举报失败，请稍后重试。");
    }
  }
  render() {
    const { search, submissions, browseVotes } = this.state;
    return (
      <React.Fragment>
        <SignInScreen />
        <p style={{ gridColumn: "auto / span 2", margin: "8px", fontSize: 16 }}>
          更多玩法<br></br>
          <a href="https://studio.sandspiel.club" target="_blank">
            {" "}
            <b>在 Sandspiel Studio 创造新元素</b>
          </a>
          <br></br>
          <a href="https://orb.farm" target="_blank">
            {" "}
            Orb.Farm
          </a>
          {"          \xa0        \xa0\xa0\xa0    "}
          <br></br>
          <a href="https://www.youtube.com/watch?v=2qfjJ-0ZeVM" target="_blank">
            {" "}
            《九种造水方法》
          </a>
        </p>
        <NavLink exact to="/browse/">
          <button>最新</button>
        </NavLink>
        <NavLink to="/browse/top/day/">
          <button>日榜</button>
        </NavLink>
        <NavLink to="/browse/top/week/">
          <button>周榜</button>
        </NavLink>
        <NavLink to="/browse/top/month/">
          <button>月榜</button>
        </NavLink>
        <NavLink exact to="/browse/top/">
          <button>年榜</button>
        </NavLink>
        <span style={{ display: "inline-block" }}>
          <input
            value={search}
            onChange={(e) => this.setState({ search: e.target.value })}
            onKeyDown={(e) =>
              e.keyCode == 13 && // I think that's enter
              search &&
              this.props.history.push(
                `/browse/search/?title=${encodeURIComponent(search)}`
              )
            }
            placeholder="搜索作品"
          />
          {search && (
            <NavLink
              to={{
                pathname: "/browse/search/",
                search: `?title=${encodeURIComponent(search)}`,
              }}
            >
              <button>搜索</button>
            </NavLink>
          )}
        </span>
        <Submissions
          submissions={submissions}
          voteFromBrowse={(submission) => this.voteFromBrowse(submission)}
          browseVotes={browseVotes}
          report={(id) => this.report(id)}
          checkVotes={(ids) => this.checkVotes(ids)}
        />
      </React.Fragment>
    );
  }
}

export default withRouter(Browse);
