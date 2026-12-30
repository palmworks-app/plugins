# stream-guest

For when you're a guest on somebody's stream and you're showing them Claude. One command makes Claude's window the right shape and its words big enough for viewers to read. Another puts it all back.

While it's on, Claude also wears a green frog skin: a pond at night behind the chat, lime and teal speech bubbles, and "Froooging" while Claude works. The lines for files read and commands run are hidden, so viewers see only the conversation. Questions and approvals still show.

You need Windows and the Claude desktop app.

## Install

In the Claude desktop app: click **+** next to the prompt box, then **Plugins**, **Add marketplace**, and type `palmworks-app/plugins`. Then add **stream-guest**. In a terminal session it's:

```
/plugin marketplace add palmworks-app/plugins
/plugin install stream-guest@persona-test
```

Then start a new chat.

## Use

1. Type `/on-stream start`. Leave the mouse and keyboard alone for a couple of seconds.
2. When your browser asks what to share, choose **Window**, then **Claude**. Nothing else on your screen can show.
3. Hide Claude's sidebar if you don't want viewers to see your chats' names.
4. When you finish, type `/on-stream end`.

## What it does to your computer

It moves and resizes Claude's own window, and presses Claude's own zoom keys (Ctrl and +, Ctrl and 0). The skin only changes how Claude looks. It doesn't change Windows' settings, touch other programs, or send anything anywhere. The code is in `window.ps1`, `hooks/register.tsx` and `hooks/frog.ts`..

It fits a box of 922 by 606 on a 1920 by 1080 stream. For another shape, change `BoxWide` and `BoxTall` at the top of `window.ps1`.
