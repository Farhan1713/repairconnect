import { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

const safe = (v: string) => JSON.stringify(v).replace(/</g, '\\u003c');

const html = (title: string, subtitle: string) => `<!doctype html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
html,body{margin:0;height:100%;background:transparent;font-family:-apple-system,Roboto,sans-serif}
.box{height:100%;border-radius:16px;background:linear-gradient(135deg,#1d4ed8,#7c3aed);position:relative;overflow:hidden;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center}
#t{font-size:28px;font-weight:800;letter-spacing:.5px;display:flex;flex-wrap:wrap;justify-content:center;padding:0 12px}
.l{display:inline-block}
#sub{font-size:14px;opacity:.9;margin-top:6px}
#gear{position:absolute;right:14px;top:10px;font-size:34px;opacity:.85}
.dot{position:absolute;width:12px;height:12px;border-radius:50%;background:rgba(255,255,255,.35)}
</style></head><body>
<div class="box">
  <div id="gear">⚙</div>
  <div class="dot" style="left:16px;top:18px"></div>
  <div class="dot" style="left:34px;bottom:16px"></div>
  <div class="dot" style="right:60px;bottom:22px"></div>
  <div id="t"></div>
  <div id="sub"></div>
</div>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js"></script>
<script>
var TITLE = ${safe(title)};
var SUB = ${safe(subtitle)};
document.getElementById('t').innerHTML = TITLE.split('').map(function (c) {
  return '<span class="l">' + (c === ' ' ? '&nbsp;' : c) + '</span>';
}).join('');
document.getElementById('sub').textContent = SUB;
if (window.gsap) {
  gsap.from('.l', { y: 30, opacity: 0, duration: 0.6, stagger: 0.05, ease: 'back.out(2)' });
  gsap.from('#sub', { y: 15, opacity: 0, delay: 0.9, duration: 0.6 });
  gsap.to('#gear', { rotation: 360, duration: 6, repeat: -1, ease: 'none' });
  gsap.to('.dot', { y: -10, duration: 1.6, repeat: -1, yoyo: true, ease: 'sine.inOut', stagger: 0.3 });
}
</script></body></html>`;

export default function Hero({ title, subtitle = '' }: { title: string; subtitle?: string }) {
  const source = useMemo(
    () => ({ html: html(title, subtitle), baseUrl: 'https://localhost' }),
    [title, subtitle]
  );
  return (
    <View style={{ height: 130, marginBottom: 14, borderRadius: 16, overflow: 'hidden' }}>
      <WebView
        originWhitelist={['*']}
        source={source}
        javaScriptEnabled
        scrollEnabled={false}
        bounces={false}
        style={{ backgroundColor: 'transparent' }}
      />
    </View>
  );
}
