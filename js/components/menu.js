import React from "react";
import { Link } from "react-router-dom";

const Menu = ({ close, children }) => {
  return (
    <div className="menu-scrim">
      <div className={"menu"}>
        {children}
        {close ? (
          <button className="x" aria-label="关闭" title="关闭" onClick={close}>
            ×
          </button>
        ) : (
          <Link to="/" className="x">
            <button aria-label="关闭" title="关闭">
              ×
            </button>
          </Link>
        )}
      </div>
    </div>
  );
};
export default Menu;
