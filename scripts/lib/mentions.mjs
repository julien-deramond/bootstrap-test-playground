// How a twbs/bootstrap issue or pull request mentions a tracking issue of this
// repository, for the status sweep (scripts/status-sweep.mjs). A merged pull
// request only fixes it when its description says so with a closing keyword
// ("Fixes owner/repo#n"). "Addresses the Range portions of owner/repo#n" says
// part of the bug is left: a human decides.

// GitHub's closing keywords.
const CLOSING = String.raw`(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)`
// Words that say the item only deals with part of the issue.
const PARTIAL = /\b(?:portions?|parts?|partly|partial(?:ly)?|half|some of|aspects?|pieces?|first step|step toward|remain(?:s|ing)?|left)\b/i

const escape = text => text.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)

// A reference to `repo` issue `number` (`owner/repo#n` or its URL), and to
// any issue of it, for lists like "Fixes owner/repo#1, owner/repo#2 and #3".
const refPattern = (repo, number) => String.raw`(?:${escape(repo)}#|https://github\.com/${escape(repo)}/(?:issues|pull)/)${number}\b`

// 'fix' when a closing keyword leads to the reference, maybe through a list of
// other references; 'partial' when the sentence says it deals with part of it;
// 'mention' for any other reference; null when the text doesn't reference it.
export function mentionOf(text, repo, number) {
  const anyRef = String.raw`(?:${refPattern(repo, String.raw`\d+`)}|#\d+)`
  const fix = new RegExp(String.raw`\b${CLOSING}:?\s+(?:${anyRef}\s*(?:,\s*(?:and\s+)?|and\s+)?)*$`, 'i')
  const ref = new RegExp(refPattern(repo, number), 'gi')
  let found = null
  for (const line of (text ?? '').split('\n')) {
    for (const match of line.matchAll(ref)) {
      const before = line.slice(0, match.index)
      if (fix.test(before)) {
        return 'fix'
      }

      // The sentence the reference is in.
      const start = Math.max(before.lastIndexOf('. ') + 1, 0)
      const end = line.indexOf('. ', match.index)
      const sentence = line.slice(start, end === -1 ? undefined : end)
      if (PARTIAL.test(sentence)) {
        found = 'partial'
      } else {
        found ??= 'mention'
      }
    }
  }

  return found
}

// Text the sweep writes into a pull request description or a comment: GitHub
// reads "closed #9" as a closing keyword and closes #9 when the pull request
// merges (#514 closed #9, #173 and #177). Words like these can come from an
// upstream title the report quotes, so every closing keyword that leads to a
// reference gets "issue" between them: "closed issue #9" closes nothing.
export function defuseClosingKeywords(text) {
  const reference = String.raw`(?:[\w.-]+/[\w.-]+)?#\d+|https://github\.com/\S+/(?:issues|pull)/\d+`
  return text.replaceAll(new RegExp(String.raw`\b(${CLOSING}):?(\s+)(?=${reference})`, 'gi'), '$1 issue ')
}
