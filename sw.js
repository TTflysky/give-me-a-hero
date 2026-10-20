const CACHE = 'sanguo-draw-v20';
const ASSETS = ['./assets/ui/bronze-frame.svg','./assets/ui/parchment-dark.jpg','./theme-ornate.css',"./","./index.html","./styles.css","./app.js","./manifest.webmanifest","./icons/icon.svg","./icons/icon-192.png","./icons/icon-512.png","./assets/cards/caiwenji.webp","./assets/cards/caocao.webp","./assets/cards/caopi.webp","./assets/cards/chengong.webp","./assets/cards/daqiao.webp","./assets/cards/dengai.webp","./assets/cards/dianwei.webp","./assets/cards/diaochan.webp","./assets/cards/fazheng.webp","./assets/cards/ganning.webp","./assets/cards/guanyu.webp","./assets/cards/guojia.webp","./assets/cards/huanggai.webp","./assets/cards/huangyueying.webp","./assets/cards/huangzhong.webp","./assets/cards/huatuo.webp","./assets/cards/huaxiong.webp","./assets/cards/jiangwei.webp","./assets/cards/liubei.webp","./assets/cards/lubu.webp","./assets/cards/lusu.webp","./assets/cards/luxun.webp","./assets/cards/lvmeng.webp","./assets/cards/machao.webp","./assets/cards/menghuo.webp","./assets/cards/pangtong.webp","./assets/cards/simayi.webp","./assets/cards/sunquan.webp","./assets/cards/sunshangxiang.webp","./assets/cards/taishici.webp","./assets/cards/weiyan.webp","./assets/cards/xiahoudun.webp","./assets/cards/xiaoqiao.webp","./assets/cards/xuchu.webp","./assets/cards/xuhuang.webp","./assets/cards/xunyu.webp","./assets/cards/xushu.webp","./assets/cards/yuanshao.webp","./assets/cards/yuji.webp","./assets/cards/zhangfei.webp","./assets/cards/zhanghe.webp","./assets/cards/zhangjiao.webp","./assets/cards/zhangliao.webp","./assets/cards/zhaoyun.webp","./assets/cards/zhoutai.webp","./assets/cards/zhouyu.webp","./assets/cards/zhugeliang.webp","./assets/cards/zuoci.webp"];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
    const copy = response.clone();
    caches.open(CACHE).then(cache => cache.put(event.request, copy));
    return response;
  }).catch(() => caches.match('./index.html'))));
});



