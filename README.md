# My Year Story

A Spotify Wrapped tells you numbers. This tells you your year.

Your Claude reads back through your chats, finds the story in them, and makes you a swipeable, illustrated page in your own words: what you were scared of in January, how you announced the good news, the small days you forgot, a roast with evidence, and a letter. There's music, a guessing game and a card you can post.

![Six slides from the made-up example](docs/preview.jpg)

*Sam and the bread are made up. Yours will look like your own year.*

## What you need

- A Claude account. The free plan can use skills too, though a busy year may hit its message limits.
- A computer for the setup, because phones can't start a chat export. The finished page works on your phone.

## 1. Get your chats

On claude.ai, open **Settings > Privacy > Export data**. Claude emails you a link. Download the file within 24 hours and keep it zipped.

## 2. Add the skill

**In the Claude app or on claude.ai**

1. Download [my-year-story.zip](https://github.com/Phemelocodemode/my-year-story/raw/main/download/my-year-story.zip). Don't unzip it.
2. In **Settings > Capabilities**, turn on code execution (also called "Create and edit files").
3. Open [claude.ai/customize/skills](https://claude.ai/customize/skills), press **+**, then **Create skill**, then **Upload a skill**, and choose the zip. If you see **Plugins** in the sidebar instead, open it and choose **Add**, then **Upload plugin**.

**In Claude Code**

```
/plugin marketplace add Phemelocodemode/my-year-story
/plugin install my-year-story@my-year-story
```

Claude Code also needs [Node.js](https://nodejs.org) 18 or newer.

## 3. Ask for it

Start a new chat, attach your export and say:

> Make my year story. Take your time and surprise me.

Claude checks a few things with you, then builds the page. Use the best model you have, because the reading and writing are what make it good. If a detail is wrong, tell it.

## Your privacy

- Your chats go only where you put them: your own Claude account, or your own computer with Claude Code. This project has no server, and nobody here can see anything.
- The finished page loads its fonts from Google Fonts. Nothing from your story is sent with that.
- Health, dating, money, family trouble and other people's secrets are left out unless you ask for them.
- The finished page is personal. If you want to post something, post the card on the last slide.
- Delete the export and the `story-work` folder when you're done.

## How it stays honest

A checker looks up every quote in your real messages and recounts every number in the guessing game. If something isn't there, the page doesn't get built. It can't tell whether a quote is used in the right context, so read yours before you show anyone.

## Credits

Idea sparked by [claude-wrapped](https://github.com/nateherkai/claude-wrapped) by Nate Herk, which is great if you want the numbers version. Made with Claude. MIT licence. Not an official Anthropic product.
