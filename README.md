# 株式会社XRift

![受付](public/thumbnail.png)

**[XRift で入る](https://app.xrift.net/world/2ee96a83-abcc-4f69-852d-f43c4ef6d773)**（ブラウザで開けます）

XRift のオフィスを舞台に、声・チャット・画面共有を部屋ごとに分けるサンプルワールドです。高層ビルの円い 1 フロアで、真ん中の受付を廊下と部屋がぐるりと囲みます。床の色が変わるところが、部屋の境目です。

使っている機能は 2 つです。

- `useRoomZone`: 部屋どうしを分けます。声・チャット・画面共有が、同じ部屋の人だけに届きます。ボックス席も、1 席ずつ部屋として扱います
- `useVoiceVolumeOverride`: 同じ部屋の中での、声の聞こえ方を決めます

フロアの中は、次のように分かれています。

- **01・02 Meeting（会議室）**: 声が部屋の中だけで聞こえます。席が離れていても、はっきり聞こえます。壁のディスプレイには、部屋ごとに別々の画面を同時に共有できます
- **03 Stage（発表ステージ）**: はじめは、壇上も客席も、部屋の全員の声が聞こえます。演台のスイッチで客席の声をオフにすると、壇上の人と、客席でマイクを持った人の声だけが全員に届きます。スクリーンに共有した画面は、部屋の中の人だけに見えます
- **04 Work（執務室）**: 声は部屋の外に漏れません。中ではふだんどおり、近くの席の人どうしで話せます
- **Booth（ボックス席）**: 会議室と執務室の間の、窓際に 3 つあります。ドアは無く、木の枠と縦の溝が入ったガラスで、座った人が周りから見えにくくしています。声は、同じ席の人どうしだけに聞こえます。敷物の上が 1 席分です。手前のソファーでは、ふだんどおり話せます
- **受付・廊下・ラウンジ**: ふだんどおりです。ボードには、まとめて「Lobby」と出ます。ラウンジの窓際は、景色を見ながら作業できるカウンター席です

## 聞こえ方

| 自分 | 相手 | 聞こえ方 | 上書きの値 |
|---|---|---|---|
| 会議室 01 | 会議室 01 | 席が離れていてもはっきり聞こえる | `1` |
| 発表ステージ（壇上・客席） | 発表ステージの壇上 | 席が離れていてもはっきり聞こえる | `1` |
| 発表ステージ（壇上・客席） | 発表ステージの客席で、マイクを持っている | 席が離れていてもはっきり聞こえる | `1` |
| 発表ステージ（壇上・客席） | 発表ステージの客席 | はっきり聞こえる。演台のスイッチがオフの間は聞こえない | `1`・`0` |
| ボックス席 | 同じボックス席 | はっきり聞こえる | `1` |
| ボックス席 | 隣の席・手前の通路やソファー | ドアが無くても聞こえない | 声が配られない |
| 執務室 | 執務室 | ふだんどおり、距離で変わる | 上書きなし |
| どこでも | 違う部屋 | 聞こえない | 声が配られない |
| ロビー | ロビー | ふだんどおり、距離で変わる | 上書きなし |

ラウンジ・ボックス席・各部屋の壁のボード「聞こえ方」に、相手ごとにいま効いている値が出ます（会議室では、ディスプレイの横の廊下側にあります）。違う部屋の人の声はもともと配られませんが、ボードに「聞こえない」と出すために、値も `0` にしています。発表ステージのスクリーンの横には、自分の声が部屋の全員に届くかどうかも出ます。どちらも、見る人ごとに中身が違います。

## 客席の声のスイッチ

演台の手元にあります。壇上の人ならだれでも切り替えられ、部屋の全員に効きます。はじめはオンで、客席の人の声も、壇上とほかの客席に聞こえます。

- オフの間、客席の人の声は、壇上にもとなりの席にも聞こえません。マイクを持った人の声は聞こえます
- 全員が出ても、そのまま残ります

## 客席のマイク

壇の手前のスタンドに 1 本あります。客席の声がオフの間も、持っている人の声は部屋の全員に届きます。PC は狙って **G**、スマホは「掴む」ボタン、VR はグリップで持ちます。座ったままでも持てます。声が届いている間は、マイクの輪が緑に光ります。

- ほかの人が持っている間は取れません
- 離すと、その場に残ります（スタンドには戻りません）
- ほかの部屋やロビーへ持ち出しても、聞こえ方は変わりません

## 入口のロックとマジックミラー

どの部屋にも、入り口の横の壁（内側）にスイッチがあります。部屋の中の人ならだれでも切り替えられ、全員の画面に反映されます。

- **入口のロック**: 外の人の前ではドアが開かなくなります。中の人はいつでも出られます。全員が出ると自動で外れます
- **マジックミラー**: 廊下からは黒い壁に見え、部屋の中からは外が見えます。全員が出ても、そのまま残ります

ドアの横の番号の下に、いまの様子（Open・In use・Locked）と中の人数が出ます。ロック中は、その線とドアの小さな光が赤くなります。

ドアが開いている間は、マジックミラーがオンでも、入り口から中が見えます。見られたくないときはロックも使います。

## しくみ

- 部屋は、`useRoomZone` に ID・名前・「その位置が部屋の中か」を答える関数を渡して、1 つずつ登録しています
- 部屋に入ると、XRift が声・チャット・画面共有をまとめて切り替えます。消したり隠したりするのではなく、違う部屋の人にはデータを配りません
- どの部屋にいるかは、足元の位置から決まります。ワールドから出入りを知らせる必要はありません。境目を行き来してもばたつかないよう、0.3 秒たってから切り替わります
- 受付・廊下・ラウンジは、まとめて「ロビー」です。ロビーの人の声とチャットも、部屋の中には届きません
- 会議室のディスプレイと発表ステージのスクリーンは、`<ScreenShareDisplay>` の `roomZoneId` で、その部屋の人だけに映しています。共有したまま部屋を出ると、共有は止まります
- 画面は、部屋の中で近くにいる人ならだれでも操作できます。物に触れられるのは 7m までなので、会議室では席に座ったまま操作できます。発表ステージの客席は、わざと届かない距離に置いています
- 部屋の中の聞こえ方は、`useVoiceVolumeOverride` の `setOverride(userId, volume)` で決めます。変わるのは**自分の耳に入る音量だけ**で、ほかの人の聞こえ方は変わりません
- そのため全員の端末がそれぞれ、相手ごとに「自分と同じ部屋にいるか」「声が届く場所にいるか」を見て音量を決めます。どこにいるかは、もともと全員に同期されている位置から分かります
- 客席の人の声が届かないのも、マイクを止めているのではなく、全員の端末がその人の音量を 0 にしているからです
- マイクを持ったことは、`<Grabbable>` の `onGrab` で全員の画面に知らされます。ただし、分かるのは「自分か、ほかの人か」だけなので、持った本人が自分の ID を `useInstanceState` で共有します
- ドアの開け閉めも、全員の端末がそれぞれ、同期されている位置から決めます。共有しているのは、ロックとマジックミラーのオン・オフだけです
- ロックで止まるのは**自分の体だけ**です。中の人が出るためにドアが開いていても、外の人の端末では当たり判定が残ります
- マジックミラーは、ガラスの廊下側に黒い板を重ねています。板は裏から見ると描かれないので、中からは外が見えます。景色を映す `<Mirror>` は、1 枚ごとに部屋をもう一度描いて重くなるので使っていません

| ファイル | 中身 |
|---|---|
| [src/rooms.ts](src/rooms.ts) | 部屋と壇上の範囲、登録する部屋（`ROOM_ZONES`）、聞こえ方の決まり（`decideVolume`） |
| [src/booths.ts](src/booths.ts) | ボックス席の並びと、1 席ごとの声の範囲 |
| [src/polar.ts](src/polar.ts) | 円いフロアの上の位置と向きを、中心からの距離と角度で決める |
| [src/hall.ts](src/hall.ts) | 発表ステージの中の位置を、スクリーンの真下からの距離で決める |
| [src/components/VoiceZones](src/components/VoiceZones/index.tsx) | 部屋とボックス席を、`useRoomZone` で登録する |
| [src/hooks/useRoomVoice.ts](src/hooks/useRoomVoice.ts) | 0.2 秒ごとに位置を見て、声の音量の上書きを切り替える |
| [src/hooks/useStageMic.ts](src/hooks/useStageMic.ts) | だれがマイクを持っているかを共有する |
| [src/hooks/useAudienceVoice.ts](src/hooks/useAudienceVoice.ts) | 客席の声のスイッチを共有する |
| [src/entrance.ts](src/entrance.ts) | ドアがだれの前で開くか、だれがぶつかるかの決まり |
| [src/hooks/useRoomControls.ts](src/hooks/useRoomControls.ts) | ロックとマジックミラーを共有する。空になった部屋のロックを外す |
| [src/components/RoomEntrance](src/components/RoomEntrance/index.tsx) | ドア・マジックミラー・スイッチ |
| [src/components/HearingBoard](src/components/HearingBoard/index.tsx) | 聞こえ方のボード |
| [src/components/RoomScreen](src/components/RoomScreen/index.tsx) | 画面を共有する、会議室のディスプレイと発表ステージのスクリーン |
| [src/components/Tower](src/components/Tower/index.tsx) | 床・天井・壁・窓・ガラス |
| [src/components/BoothHall](src/components/BoothHall/index.tsx) | ボックス席と、その手前のソファー |
| [src/components/Lounge](src/components/Lounge/index.tsx) | ラウンジのソファーと、窓際のカウンター席 |
| [src/components/SofaSet](src/components/SofaSet/layout.ts) | 弧の形のソファーと、丸机・丸椅子・ランプの一式 |
| [src/components/Skyline](src/components/Skyline/index.tsx) | 窓の外の街と空、走る車 |
| [src/components/Rotunda](src/components/Rotunda/index.tsx) | 受付の棚と小物、丸いベンチ、鏡に見せる天井 |
| [src/clocks.ts](src/clocks.ts) | 時計を掛ける所と、針の角度 |
| [src/components/Clocks](src/components/Clocks/index.tsx) | 壁の時計 |
| [src/hooks/useFootsteps.ts](src/hooks/useFootsteps.ts) | 歩いた人の足音を鳴らす |
| [src/hooks/useMusic.ts](src/hooks/useMusic.ts) | BGM を流す |
| [src/footsteps](src/footsteps) | 床の素材、アバターの足が着く時刻、足音の作り方、聞こえ方 |
| [src/lettering](src/lettering/index.ts) | 番号と英字のサインの字の形 |
| [src/components/XRiftLogo](src/components/XRiftLogo/index.tsx) | 立体のロゴ |

会議室を増やすときは `MEETING_ROOMS` に足します（範囲は角度の `from`・`to`、入り口の場所は `entrance`）。`useRoomZone` への登録もいっしょに増えます。`id` は英数字と `-` `_` の 32 文字までです。執務室のように、中でも距離で変わる部屋にするなら `fadesWithDistance` を付けます。

ボックス席の数・大きさ・間隔は、[src/booths.ts](src/booths.ts) の `BOOTH` で変えられます。ベンチ・机・目隠し・敷物・声の範囲がいっしょに動きます。

席（`Seat`）が家具の当たり判定の箱に入るときは、箱と同じ `RigidBody` の中に置きます。別にすると、箱にさえぎられて、席を狙っても選べません。

## 足音

歩くと、床の素材（タイル・じゅうたん・木の壇）に合わせた足音が鳴ります。ほかの人の足音も、いる方向と距離に合わせて聞こえます。声と同じで、部屋やボックス席が違えば聞こえません。

- 足音のファイルは使わず、[src/footsteps/sound.ts](src/footsteps/sound.ts) の計算で作っています。音の高さや響き、床ごとの大きさ（`loudness`）は `RECIPES`、全体の大きさは [src/footsteps/hearing.ts](src/footsteps/hearing.ts) の `OWN_VOLUME` と `NEARBY_VOLUME` で変えられます
- 鳴る間隔は、XRift のアバターの歩く動きに合わせています（[src/footsteps/gait.ts](src/footsteps/gait.ts)）
- 音は `useWorldAudio` の出口へ出すので、XRift の「ワールドの音量」で小さくできます

## BGM

部屋の外と執務室、ボックス席で、小さく音楽が流れます。昼と夜で曲が変わり、声が主役の会議室と発表ステージでは消えます。

- 曲は [public](public) の `music-day.mp3` と `music-night.mp3`（ChatGPT で作ったもの）。同じ曲の別アレンジで、長さ（128 秒）も拍もそろっているので、同じ位置で鳴らしたまま大きさだけを入れ替えています（[src/music/player.ts](src/music/player.ts)）
- 大きさは [src/music/mix.ts](src/music/mix.ts) の `MUSIC_VOLUME`、流す場所は [src/rooms.ts](src/rooms.ts) と [src/booths.ts](src/booths.ts) の `hasMusic` で変えられます
- 曲を差し替えるときは、つなぎ目が途切れないよう、曲の終わりの 0.25 秒を頭に、頭の 0.25 秒を終わりに足してから MP3 にします。長さが変わるなら `LOOP_SECONDS` も合わせます

## 時計

受付と各部屋の壁に時計があります。XRift の共有の時刻（`useServerClock`）を使うので、針は全員でそろいます。時差のある人には、その人の地域の時刻で見えます。昼と夜の景色の切り替えとは連動しません。

- 時計を足すときは [src/clocks.ts](src/clocks.ts) の `CLOCKS` に、壁・位置・大きさ・見た目（`look`）を足します。色と太さは [dial.ts](src/components/Clocks/dial.ts) の `LOOKS` で変えられます
- 針は全部まとめて 1 回で描くので、時計を増やしても描く回数は変わりません

## 昼と夜

ラウンジの壁の「Night」を押すと、窓の外が昼と夜で入れ替わります。同じ景色を見ながら話せるよう、全員の景色がいっしょに変わります（[src/hooks/useNightView.ts](src/hooks/useNightView.ts)）。夜の間は、夜景が映えるように部屋の照明も落とします。

- 昼と夜の空の色は [src/components/Skyline/skyColor.ts](src/components/Skyline/skyColor.ts) の `COLORS`、部屋の明るさは [src/components/Lighting/nightLook.ts](src/components/Lighting/nightLook.ts) の `LIGHTS` で変えられます
- 建物は昼と同じ形のまま、窓だけを光らせます。どの部屋の明かりが点くかは [src/components/Skyline/facades.ts](src/components/Skyline/facades.ts) の `roomLight` で決まります
- 街灯・航空障害灯・星は [src/components/Skyline/nightLights.ts](src/components/Skyline/nightLights.ts) で置いています。何千個もありますが、まとめて 1 回で描きます。遠くの明かりは 1 つずつまたたきます。強さは [materials.ts](src/components/Skyline/materials.ts) の `TWINKLE` で変えられます
- 窓の外の景色や部屋の素材を足したときは、夜の見え方も確かめます。光の計算をしない素材（`MeshBasicMaterial`）は、`nightLook.ts` に夜の色を足さないと、夜も昼の明るさのまま残ります

## 見た目

- フロアの広さと天井の高さは [src/constants.ts](src/constants.ts) の `TOWER` で決まります。家具は窓や部屋の真ん中からの距離で置いているので、少しの変更ならいっしょに動きます。発表ステージの中だけは [src/hall.ts](src/hall.ts) と [src/components/StageRoom/constants.ts](src/components/StageRoom/constants.ts) も合わせます
- 発表ステージの壇は、客席の正面を向くように、丸い建物に対して斜めに置いています。客席は真ん中に通路をはさんだ 4 列で、1 列ごとに 25cm ずつ高くし、椅子を半分ずつずらしています（[src/components/StageRoom/constants.ts](src/components/StageRoom/constants.ts)）
- 会議室のディスプレイと発表ステージのスクリーンは、だれも画面を共有していない間と、部屋の外から見たときに、`public` の `meeting-screen.jpg` と `stage-screen.jpg` を出します。差し替えるときは 16:9 の画像にします。画像は 1 台ごとにグラフィックメモリを使うので、2 台ある会議室のものは小さくしています
- それ以外は、画像や 3D モデルのファイルは使わず、形も模様もコードで作っています。細かい物は 1 つにまとめて、描く回数を減らしています
- 窓の外は、六本木から見た東京です。東京タワー・海の橋・新宿・スカイツリーの方角をそろえています。東京タワーの手前の建物は、塔を隠さない高さに抑えています（`getHeightLimit`。隠れないことは `skyline.test.ts` で確かめています）。スカイツリーは立面図と写真に合わせて [src/components/Skyline/skytree](src/components/Skyline/skytree/index.ts) で組んでいて、夜は「粋」のライトアップです。目印のビルは [src/components/Skyline/towers.ts](src/components/Skyline/towers.ts)、空と光の色は [src/components/Skyline/skyColor.ts](src/components/Skyline/skyColor.ts) で変えられます
- 遠くの街は、奥行きの目盛りを配り直してから描いています（[materials.ts](src/components/Skyline/materials.ts) の `PROJECT`）。景色に物を足すときも、`gl_Position` は `project()` で決めます。そのまま描くと、遠くの物どうしの前後が決まらずにちらつきます
- 大通りと首都高の車は、時刻から位置を決めて走らせています（[src/components/Skyline/traffic](src/components/Skyline/traffic)）。約 2,800 台ありますが、昼は 1 回、夜はライトと合わせて 2 回で描きます。車の間隔・速さ・色は `cars.ts` で変えられます。夜は、こちらへ来る車が白、離れていく車が赤く光ります。車の動きは人によって違います
- 床と天井の影と明るさは、ワールドに入ったときに 1 回だけ計算して図に描き、使い回しています（[src/shading](src/shading)）。影を落とすのは `castShadow` を付けた物だけです。動く物には付けません。アバターや、あとから置いた物の影も付きません
- 窓の日だまり、机や壇の上の明るさは [src/shading/lightMaps.ts](src/shading/lightMaps.ts)、石の床に映る窓は [src/shading/reflection.ts](src/shading/reflection.ts) で変えられます。映るのは窓と照明だけで、人や家具は映りません
- 動かない物は、[StaticBatch](src/components/StaticBatch/index.tsx) の中に置くと、素材ごとに 1 つにまとめて描きます。椅子が何十脚あっても、描くのは 1 回です。動く物と見た目が変わる物には、`userData={KEEP_SEPARATE}` を付けて外します。付け忘れると、動かしても見た目が変わりません
- グラフィックメモリ（VRAM）は 50MB 以内に収めています。物を足すときは `mergeParts` でまとめると、向きや色を小さい型で持つので、ふつうに置くより少なく済みます。模様を張らない素材なら `isPlain` を付けます
- 部屋の前のガラスの白い線は、1 枚の帯の上に計算で描いています（[src/shading/film.ts](src/shading/film.ts)）。離れて線が細かくなると、ならした濃さの帯に変わるので、ちらつきません
- 色は [src/constants.ts](src/constants.ts) の `COLORS` と `ACCENTS`、木目やタイルの模様は [src/textures/patterns.ts](src/textures/patterns.ts) で変えられます
- 棚の並びは、`createRandom` に渡す数字を変えると変わります
- 受付の天井は、上下を逆にした棚を天井の上に置いて、鏡に見せています（人は映りません）
- サインの字の形は、three.js に付いている Helvetiker から、使う字だけを抜き出したものです（[ライセンス](src/lettering/LICENSE-Helvetiker.txt)）。`createLettering` で使う字を増やすときは、`glyphs.json` にも足します
- ロゴは [xrift.net/assets](https://xrift.net/assets) で配っている SVG の形をそのまま使っています。色と縦横の比率は変えず、明るい壁には紫、暗い壁には白を使います

## 部屋で区切れないもの

`useRoomZone` で分かれるのは、声・チャット・画面共有です。次のものは、部屋に関係なくインスタンスの全員に見えます。

- アバターと位置・名札・エモート
- 置いた物（置いた画像も）
- ワールドの状態（ロックやマジックミラー、昼と夜など、`useInstanceState` で共有しているもの）
- だれがどの部屋にいるか

姿も見せたくない話をするときは、インスタンスを分けてください。

客席の声のスイッチがオフの間は、聞こえなくしているだけで、客席の人の声のデータは部屋の全員の端末に届いています。

## 確かめ方

### 1 人で（ローカル）

```bash
npm install
npm run dev
```

仮の参加者が 9 人います（ラウンジ・執務室・会議室 01・会議室 02・ボックス席 2・ボックス席の通路・出入りする人・壇上・客席）。歩いて部屋に入ると、ボードの表示が切り替わります。声は鳴りません。

`useRoomZone` の部屋に入ったかどうかは、Esc で開くダッシュボードの「デバッグウィンドウ」をオンにすると、`Room` の行に出ます。

### 2 人以上で（XRift）

ローカルでは声・チャット・画面共有が動かないので、実際の分かれ方は XRift にアップロードして確かめます。

1. 2 人ともロビーで話す（離れると小さくなる）
2. 1 人が会議室に入る（お互いに聞こえなくなる）
3. それぞれチャットに書く（お互いに、相手の発言が出ない）
4. もう 1 人も同じ会議室に入る（はっきり聞こえ、チャットも届く）
5. 1 人が席に座ったまま、ディスプレイに画面を共有する（もう 1 人にも見える）
6. もう 1 人が隣の会議室へ移る（壁 1 枚の距離でも、声も画面も届かない）
7. その人も画面を共有する（それぞれの部屋に、別々の画面が映る）
8. 2 人とも発表ステージの客席に座る（会議室の共有は止まる。席が離れていても、お互いに聞こえる）
9. 1 人が壇に上がる（お互いに聞こえる）
10. 壇上の人が、演台のスイッチをオフにする（客席の声が壇上に聞こえなくなり、壇上の声は客席に聞こえたまま）
11. もう 1 人が客席でマイクを持つ（お互いに聞こえる）
12. マイクを離す（客席の声が、また壇上に聞こえなくなる）
13. 壇上の人が客席へ戻る（となりの席でも、お互いに聞こえない）
14. 2 人とも壇に上がり、演台のスイッチをオンに戻す（お互いに聞こえる）
15. 1 人がスクリーンに画面を共有する（もう 1 人にも見える）
16. もう 1 人が廊下に出て、ガラス越しにスクリーンを見る（ふだんの画像が見え、共有した画面の音も聞こえない）
17. 共有している人も部屋を出る（共有が止まる）
18. 1 人が部屋の中でロックする（もう 1 人は外から入れず、中の人は出られる）
19. 中の人が出る（ロックが外れて、また入れる）
20. 2 人とも執務室に入る（席が離れると小さくなり、ロビーの声は聞こえない）
21. 2 人とも同じボックス席に座り、1 人が隣の席へ移る（同じ席でははっきり聞こえ、隣の席とは聞こえない）
22. 中の人がマジックミラーをオンにする（廊下からは黒い壁に見え、中からは外が見える）

## コマンド

```bash
npm run dev        # 開発サーバー
npm test           # テスト
npm run typecheck  # 型チェック
npm run build      # ビルド
xrift upload       # XRift にアップロード
```

自分のワールドとして `xrift upload` すると、ワールドの ID が `.xrift/world.json` に入ります。このファイルは Git に入れていません。

## ライセンス

コードは [MIT ライセンス](LICENSE)です。次の 2 つは、それぞれの決まりに従ってください。

- XRift のロゴ（[src/components/XRiftLogo](src/components/XRiftLogo)・`public` の画像の中）: [xrift.net/assets](https://xrift.net/assets)
- サインの字の形（[src/lettering/glyphs.json](src/lettering/glyphs.json)）: [src/lettering/LICENSE-Helvetiker.txt](src/lettering/LICENSE-Helvetiker.txt)
