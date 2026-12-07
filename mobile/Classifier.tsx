import { useRef, useEffect } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { ML_MODEL_URL } from './config';

const CATEGORIES = ['Phone', 'Laptop', 'Tablet', 'TV', 'Refrigerator', 'Washing Machine', 'Other'];

// Hidden page that loads your Teachable Machine model and classifies images on the phone
const page = (modelUrl: string) => `<!doctype html><html><body>
<script src="https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@1.3.1/dist/tf.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/@teachablemachine/image@0.8/dist/teachablemachine-image.min.js"></script>
<script>
var MODEL_URL = ${JSON.stringify(modelUrl)};
var model = null;
function send(o) { window.ReactNativeWebView.postMessage(JSON.stringify(o)); }
async function loadModel() {
  try {
    model = await tmImage.load(MODEL_URL + 'model.json', MODEL_URL + 'metadata.json');
    send({ type: 'ready' });
  } catch (e) {
    send({ type: 'error', message: 'Model failed to load: ' + e.message });
  }
}
async function run(url) {
  try {
    var img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise(function (res, rej) {
      img.onload = res;
      img.onerror = function () { rej(new Error('Image could not be read')); };
      img.src = url;
    });
    var preds = await model.predict(img);
    send({ type: 'result', predictions: preds });
  } catch (e) {
    send({ type: 'error', message: e.message });
  }
}
function onMsg(ev) {
  try {
    var d = JSON.parse(ev.data);
    if (d.type === 'classify') run(d.url);
  } catch (e) {}
}
document.addEventListener('message', onMsg);
window.addEventListener('message', onMsg);
loadModel();
</script></body></html>`;

export default function DeviceClassifier({ photoUrl, onResult, onError }: any) {
  const ref = useRef<any>(null);
  const ready = useRef(false);
  const urlRef = useRef(photoUrl);
  urlRef.current = photoUrl;

  const send = () => {
    const small = String(urlRef.current).replace('/upload/', '/upload/w_224,h_224,c_fill,g_auto,f_jpg/');
    ref.current?.postMessage(JSON.stringify({ type: 'classify', url: small }));
  };

  useEffect(() => {
    if (!ML_MODEL_URL) onError('Add your model link to config.ts');
  }, []);
  useEffect(() => { if (ready.current) send(); }, [photoUrl]);

  const onMessage = (e: any) => {
    let d: any;
    try { d = JSON.parse(e.nativeEvent.data); } catch { return; }
    if (d.type === 'ready') {
      ready.current = true;
      send();
    } else if (d.type === 'result') {
      const preds: any[] = (d.predictions || []).slice().sort((a: any, b: any) => b.probability - a.probability);
      const top = preds[0];
      const guesses = preds.slice(0, 3)
        .map(p => p.className + ' ' + Math.round(p.probability * 100) + '%').join(', ');
      if (top && top.probability >= 0.6 && CATEGORIES.includes(top.className)) {
        onResult(top.className, `${top.className} ${Math.round(top.probability * 100)}%`);
      } else {
        onResult(null, 'not sure. Top guesses: ' + guesses);
      }
    } else if (d.type === 'error') {
      onError(d.message);
    }
  };

  if (!ML_MODEL_URL) return null;
  return (
    <View style={{ height: 1, width: 1, opacity: 0.01 }} pointerEvents="none">
      <WebView
        ref={ref}
        originWhitelist={['*']}
        javaScriptEnabled
        source={{ html: page(ML_MODEL_URL), baseUrl: 'https://localhost' }}
        onMessage={onMessage}
      />
    </View>
  );
}
