"use client";

import React, { useMemo } from "react";
import DOMPurify from "dompurify";

interface SafeHtmlProps {
  html: string | null | undefined;
  className?: string;
  as?: "div" | "section" | "span";
}

const ALLOWED_TAGS = [
  "p", "br", "strong", "b", "em", "i", "u", "s",
  "ul", "ol", "li", "h2", "h3", "h4", "blockquote", "a", "img", "span",
];
const ALLOWED_ATTR = ["href", "title", "target", "rel", "src", "alt", "width", "height", "style"];

/**
 * Render HTML do admin soạn (mô tả sản phẩm) sau khi lọc bằng DOMPurify.
 * Backend đã lọc khi lưu; đây là lớp phòng vệ thứ hai ở phía hiển thị.
 */
export const SafeHtml: React.FC<SafeHtmlProps> = ({ html, className, as = "div" }) => {
  const clean = useMemo(() => {
    if (!html) return "";
    if (typeof window === "undefined") return "";
    return DOMPurify.sanitize(html, {
      ALLOWED_TAGS,
      ALLOWED_ATTR,
      ALLOWED_URI_REGEXP: /^(?:https?:|mailto:)/i,
    });
  }, [html]);

  if (!clean) return null;
  const Tag = as;
  return <Tag className={className} dangerouslySetInnerHTML={{ __html: clean }} />;
};
