// Clip the selection to message bodies, excluding status and action controls.
export function selectedMessageText(container, range) {
  return [...container.querySelectorAll(".sidequest-message-body")]
    .filter((body) => range.intersectsNode(body))
    .map((body) => {
      const part = body.ownerDocument.createRange();
      part.selectNodeContents(body);
      if (range.compareBoundaryPoints(0, part) > 0)
        part.setStart(range.startContainer, range.startOffset);
      if (range.compareBoundaryPoints(2, part) < 0)
        part.setEnd(range.endContainer, range.endOffset);
      return part.toString();
    })
    .filter(Boolean)
    .join("\n");
}
