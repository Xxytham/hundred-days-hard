#!/usr/bin/env bash
# Snapshots everything unfinished onto the branch backup/night, without touching anyone's working folder:
# one commit whose parents are main, the head to head and each helper's work as they are now, and whose files are
# main's plus night-drafts/ (designs, the flipbook, the hunters' notes). Each run replaces the last snapshot; the
# branch is only ever written by this script.
set -euo pipefail
R=/home/user/hundred-days-hard; S=/tmp/claude-0/s/281947574795/scratchpad; G="git -C $R"
sig=$'\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01GLKwKhhBMuZWphQy1JhbYG'
snap() { # working folder, name -> a commit of its files as they are, on top of its own history
  local i; i=$(mktemp -u); local h; h=$(git -C "$1" rev-parse HEAD)
  GIT_INDEX_FILE=$i git -C "$1" read-tree HEAD; GIT_INDEX_FILE=$i git -C "$1" add -A . 2>/dev/null
  local t; t=$(GIT_INDEX_FILE=$i git -C "$1" write-tree); rm -f "$i"
  if [ "$t" = "$(git -C "$1" rev-parse 'HEAD^{tree}')" ]; then echo "$h"; else git -C "$1" commit-tree "$t" -p "$h" -m "Backup: $2, unfinished$sig"; fi
}
M=$(snap $R main); P=(-p "$M")
for w in "$R"/.claude/worktrees/*/; do n=$(basename "$w"); c=$(snap "$w" "$n"); P+=(-p "$c"); echo "$n $(echo $c | cut -c1-9)"; done
i=$(mktemp -u); export GIT_INDEX_FILE=$i; $G read-tree "$M"
for d in designs hunt; do
  [ $d = hunt ] && img="-not -name *.png" || img=""
  (set -f; cd $S/$d && find . -type f -size -900k -not -path '*/node_modules/*' -not -path '*/.git/*' -not -path '*/_dev/*' -not -path '*/out*/*' -not -path '*/repo/*' -not -name '*.tgz' $img -print0) | while IFS= read -r -d '' f; do printf '100644 %s\t%s\n' "$($G hash-object -w "$S/$d/$f")" "night-drafts/$d/${f#./}"; done | $G update-index --index-info
done
for f in backup.sh looks.mjs; do printf '100644 %s\t%s\n' "$($G hash-object -w $S/$f)" "night-drafts/$f"; done | $G update-index --index-info
T=$($G write-tree); unset GIT_INDEX_FILE; rm -f "$i"
C=$($G commit-tree "$T" "${P[@]}" -m "Backup of the night's unfinished work$sig")
$G push -q --force origin "$C:refs/heads/backup/night" && echo "pushed $C"; $G ls-tree -r -l "$C" night-drafts | awk '{n++; s+=$4} END {print n " draft files, " s/1048576 " MB"}'
