import {
  GestureRecognizer,
  FilesetResolver
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/vision_bundle.mjs";

let player = "";

const camera = document.querySelector("#camera");
const result = document.querySelector("#result");
const score = document.querySelector("#score");
const status = document.querySelector("#status");
const startButton = document.querySelector("#start");
const stopButton = document.querySelector("#stop");
const hands = ["グー", "チョキ", "パー"];

let recognizer;
let stream;
let running = false;
let frameId;
let lastTime = -1;
let wins = 0;
let losses = 0;
let draws = 0;


// AIモデルの準備
async function setupAI() {

  const vision =
    await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm"
    );

  recognizer =
    await GestureRecognizer.createFromOptions(vision, {

      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task"
      },

      runningMode: "VIDEO",
      numHands: 1

    });

}

// カメラの起動
async function startCamera() {

  if (running) return;

  startButton.disabled = true;
  stopButton.disabled = true;

  try {

    status.textContent = "AIモデルを準備しています…";

    if (!recognizer) {
      await setupAI();
    }

    stream =
      await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user"
        },
        audio: false
      });

    camera.srcObject = stream;
    await camera.play();

    lastTime = -1;
    running = true;

    status.textContent = "カメラ起動中";
    stopButton.disabled = false;

    detectGesture();

  } catch (error) {

    stopCamera();
    status.textContent = error.message;
    console.error(error);

  }

}

// AIによるジェスチャー認識
function detectGesture() {

  if (!running) return;

  if (
    camera.readyState >= 2 &&
    camera.currentTime !== lastTime
  ) {

    lastTime = camera.currentTime;

    const prediction =
      recognizer.recognizeForVideo(
        camera,
        performance.now()
      );

    const hand = prediction.gestures[0]?.[0];

    if (hand) {
        const gesture = hand.categoryName;
        updatePlayer(gesture);


        if (gesture=="Closed_Fist") {
            result.textContent = "✊グー";
        } else if (gesture=="Victory") {
            result.textContent = "✌チョキ";
        } else if (gesture=="Open_Palm") {
            result.textContent = "✋パー";
        } else if (gesture=="Thumb_Up") {
            result.textContent = "👍いいね";
        } else if (gesture=="Thumb_Down") {
            result.textContent = "👎よくない";
        } else if (gesture=="Pointing_Up") {
            result.textContent = "☝️人差し指";
        } else if (gesture=="ILoveYou") {
            result.textContent = "🤟ILOVEYOU";
        } else if (gesture=="None") {
            result.textContent = "該当なし";
        } else {
            updatePlayer("");
        }

        score.textContent = 
            Math.round(hand.score * 100) + "%";
    }

  }

  frameId = requestAnimationFrame(detectGesture);

}

// カメラ停止
function stopCamera() {

  running = false;

  cancelAnimationFrame(frameId);

  if (stream) {
    stream.getTracks().forEach(track => track.stop());
    stream = null;
  } else {
    updatePlayer("");
  }

  camera.srcObject = null;

  result.textContent = "未認識";
  score.textContent = "";
  status.textContent = "カメラ停止中";

  startButton.disabled = false;
  stopButton.disabled = true;

}

// プレイヤーの手を変数に保持する
function updatePlayer(gesture) {

  if (gesture === "Closed_Fist") {

    player = "グー";

  } else if (gesture === "Victory") {

    player = "チョキ";

  } else if (gesture === "Open_Palm") {

    player = "パー";

  } else {

    player = "";

  }

  document.querySelector("#playerHand").textContent =
    player || "未認識";

}

// コンピューターの手を決める
function getComputerHand() {

  const index =
    Math.floor(Math.random() * hands.length);

  return hands[index];

}

// 勝敗を判定する
function judge(player, computer) {

  if (player === computer) {

    return "あいこ";

  } else if (

    (player === "グー" && computer === "チョキ") ||

    (player === "チョキ" && computer === "パー") ||

    (player === "パー" && computer === "グー")

  ) {

    return "勝ち";

  } else {

    return "負け";

  }

}

// 対戦ボタンとゲーム処理を接続する
function playGame() {

  // プレイヤーの手が有効か確認する
  if (player === "") {

    alert("グー・チョキ・パーを出してください");

    return;

  }

  // コンピューターの手を決定する
  const computer = getComputerHand();

  // 勝敗を判定する
  const outcome = judge(player, computer);

  // コンピューターの手を表示する
  document.querySelector("#computerHand").textContent =
    computer;

  // 勝敗を表示する
  document.querySelector("#battleResult").textContent =
    outcome;

  updateScore(outcome);

}

document.querySelector("#battleButton")
  .addEventListener("click", playGame);

// スコアを管理する
function updateScore(outcome) {

  if (outcome === "勝ち") {

    wins++;

  } else if (outcome === "負け") {

    losses++;

  } else if (outcome === "あいこ") {

    draws++;

  }

  showScore();

}

function showScore() {

  document.querySelector("#winCount").textContent =
    wins;

  document.querySelector("#loseCount").textContent =
    losses;

  document.querySelector("#drawCount").textContent =
    draws;

}

document.querySelector("#resetScore")
  .addEventListener("click", function () {

    wins = 0;
    losses = 0;
    draws = 0;

    showScore();

    document.querySelector("#computerHand").textContent =
      "未選択";

    document.querySelector("#battleResult").textContent =
      "対戦待ち";

  });

// PC用テストモード
document.querySelector("#testRock")
  .addEventListener("click", function () {

    if (running) return;

    updatePlayer("Closed_Fist");

  });

document.querySelector("#testScissors")
  .addEventListener("click", function () {

    if (running) return;

    updatePlayer("Victory");

  });

document.querySelector("#testPaper")
  .addEventListener("click", function () {

    if (running) return;

    updatePlayer("Open_Palm");

  });

startButton.addEventListener("click", startCamera);
stopButton.addEventListener("click", stopCamera);
stopButton.disabled = true;
