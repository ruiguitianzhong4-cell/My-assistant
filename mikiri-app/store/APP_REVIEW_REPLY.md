# App Review への返信（Guideline 2.1 Information Needed）

App Store Connect の App Review ページで返信し、同じ文を「App Review に関する情報 → メモ」にも貼る。
画面収録（実機・最新iOS）を添付する。

```
Hello App Review team,

Thank you for reviewing Mikiri. Here is the requested information. A screen recording captured on a physical iPhone is attached.

1. Screen recording
The recording starts from launching the app and shows: the first-launch name entry, a full play session, the leaderboard, reporting and hiding a player name, and buying coins with In-App Purchase (sandbox).

2. Purpose and target audience
Mikiri is a one-tap timing game with a samurai theme. Enemies feint and then strike; the player taps at the exact moment to counter. It is for casual players aged 13+ who enjoy short reflex games. Value: a quick, skill-based challenge with online leaderboards.

3. How to use the main features
- No account, sign-up or login is needed. Tap "始める" (Start) on the title screen to play.
- On first launch the player chooses a display name for the leaderboard.
- Leaderboard: tap "🏆 ランキング" (Ranking) on the title screen.
- Cosmetics and one-time helper items: title screen -> "👘 装い・道具" (Gear & Items).
- Coin shop (In-App Purchase): "装い・道具" -> "💰 銭を買う" (Buy coins).
- Rewarded ads are optional (e.g. revive once, or get one item per day).

4. External services
- Google Firebase (anonymous authentication and Cloud Firestore) for the online leaderboard and player reports. No email, password or personal account is collected.
- Google AdMob for rewarded and interstitial ads (with the App Tracking Transparency prompt).
- Apple StoreKit for In-App Purchases.

5. Regional differences
The app works the same in every region where it is available. There are no region-specific features or content.

6. Regulated industry / third-party material
Not applicable. All characters, art and music are original.

7. In-App Purchases
Five consumable coin packs (500 / 1,700 / 3,600 / 8,000 / 17,500 coins). Coins unlock cosmetic outfits and buy helper items for one play. Coins are also earned by playing, so the whole game can be enjoyed without paying.

User-generated content
The only user-generated content is the leaderboard display name (max 12 characters).
- Filter: names are checked against a list of prohibited words before they can be used.
- Terms: the name screen states that offensive names are prohibited and will be removed.
- Report: tap any other player's name on the leaderboard -> "🚩 この名前を通報する" (Report this name). Reports are stored for the developer, who reviews them and deletes offending entries within 24 hours.
- Block: in the same menu, "この人を非表示にする" (Hide this player) removes that player from the user's leaderboard immediately (can be undone).
- Contact: the support URL on the App Store page.

Thank you.
```
