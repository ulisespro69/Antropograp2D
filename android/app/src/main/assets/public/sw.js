/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-f0c192c2'], (function (workbox) { 'use strict';

  self.addEventListener('message', event => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
      self.skipWaiting();
    }
  });

  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "test.jpg",
    "revision": "63c9fd8cc1f56b9f18593f4e6743cc1b"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "c727ee74824c81602d326e916e5970ef"
  }, {
    "url": "pwa-512x512.png",
    "revision": "0c7c20d1e5536db864c9a3f7b57737e7"
  }, {
    "url": "pwa-192x192.png",
    "revision": "b93c81be8c8b6ca12239f79dfdd0d2c9"
  }, {
    "url": "index.html",
    "revision": "99778f328ce967f40f5b7c24271127f3"
  }, {
    "url": "icon.svg",
    "revision": "a64e16fd6f80a2d167813c796b628c39"
  }, {
    "url": "favicon.ico",
    "revision": "3ec0f451ab3978d859def30211dd9fb9"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "4277fca025d4846b4a9b4c47a3453bdf"
  }, {
    "url": "Somatograma.jpg",
    "revision": "151dbec9ff2795105783ed92cfa59d68"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/web-Dvo-xb7n.js",
    "revision": null
  }, {
    "url": "assets/web-BrrhO39s.js",
    "revision": null
  }, {
    "url": "assets/purify.es-DnXlX6VJ.js",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-vietnamese-700-normal-CV6qDkkj.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-vietnamese-700-normal-BCh_uG_5.woff",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-vietnamese-600-normal-Y4VTTRme.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-vietnamese-600-normal-5YsyKbU1.woff",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-vietnamese-500-normal-DiU8zqi-.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-vietnamese-500-normal-CvE5C8T-.woff",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-vietnamese-400-normal-Cg2kxhWu.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-vietnamese-400-normal-B8TCSmUq.woff",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-ext-700-normal-BajbvANd.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-ext-700-normal-8-d-IyIQ.woff",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-ext-600-normal-DQgPU_Cg.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-ext-600-normal-B0WRRYJ1.woff",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-ext-500-normal-CqEEAICU.woff",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-ext-500-normal-9VZagAe1.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-ext-400-normal-D127hM_v.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-ext-400-normal-2ppkqaOR.woff",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-700-normal-DqEcQeE5.woff",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-700-normal-CfpNZvy6.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-600-normal-DLTa1BUW.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-600-normal-BR_Ojra4.woff",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-500-normal-DYtqi0QS.woff",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-500-normal-Bf-nb4oT.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-400-normal-Dhut76fR.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-400-normal-BDKaGhyp.woff",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-vietnamese-600-normal-OWROknRo.woff",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-vietnamese-500-normal-DNRqzVM1.woff",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-vietnamese-400-normal-CqNFfHCs.woff",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-latin-ext-600-normal-DObL3zCW.woff",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-latin-ext-600-normal-BfB_LPfz.woff2",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-latin-ext-500-normal-ckzbgY84.woff",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-latin-ext-500-normal-Cut-4mMH.woff2",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-latin-ext-400-normal-fXTG6kC5.woff",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-latin-ext-400-normal-Bc8Ftmh3.woff2",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-latin-600-normal-C8RAYTDA.woff2",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-latin-600-normal-BfsvjouI.woff",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-latin-500-normal-CJOVTJB7.woff",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-latin-500-normal-BWZEU5yA.woff2",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-latin-400-normal-V6pRDFza.woff2",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-latin-400-normal-6-qcROiO.woff",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-greek-600-normal-mc2nkWzM.woff",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-greek-600-normal-H7WoG9Et.woff2",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-greek-500-normal-JpySY46c.woff2",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-greek-500-normal-D7SFKleX.woff",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-greek-400-normal-C190GLew.woff2",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-greek-400-normal-B9oWc5Lo.woff",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-cyrillic-600-normal-EVf6-Yzo.woff2",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-cyrillic-600-normal-8K4wrrwR.woff",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-cyrillic-500-normal-DmUKJPL_.woff2",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-cyrillic-500-normal-DJqRU3vO.woff",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-cyrillic-400-normal-ugxPyKxw.woff",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-cyrillic-400-normal-BEIGL1Tu.woff2",
    "revision": null
  }, {
    "url": "assets/index.es-Dq_TTnL6.js",
    "revision": null
  }, {
    "url": "assets/index-CQ8qXdDD.css",
    "revision": null
  }, {
    "url": "assets/index-41IyVDNe.js",
    "revision": null
  }, {
    "url": "assets/html2canvas-BzcVQQWQ.js",
    "revision": null
  }, {
    "url": "assets/aistudio/user_silhouette_white.png",
    "revision": null
  }, {
    "url": "assets/aistudio/somatotipo_clean.png",
    "revision": null
  }, {
    "url": "assets/aistudio/proporcionalidades_clean.png",
    "revision": null
  }, {
    "url": "assets/aistudio/prop_pie.png",
    "revision": null
  }, {
    "url": "assets/aistudio/prop_lres.png",
    "revision": null
  }, {
    "url": "assets/aistudio/prop_lrei.png",
    "revision": null
  }, {
    "url": "assets/aistudio/prop_irmi.png",
    "revision": null
  }, {
    "url": "assets/aistudio/prop_estatura.png",
    "revision": null
  }, {
    "url": "assets/aistudio/prop_envergadura.png",
    "revision": null
  }, {
    "url": "assets/aistudio/prop_crural.png",
    "revision": null
  }, {
    "url": "assets/aistudio/prop_cormico.png",
    "revision": null
  }, {
    "url": "assets/aistudio/prop_braquial.png",
    "revision": null
  }, {
    "url": "assets/aistudio/prop_acromio.png",
    "revision": null
  }, {
    "url": "assets/aistudio/muscle_lee_transparent.png",
    "revision": null
  }, {
    "url": "assets/aistudio/medidas_clean.png",
    "revision": null
  }, {
    "url": "assets/aistudio/logo_antropograp2d_clean.png",
    "revision": null
  }, {
    "url": "assets/aistudio/kj_efe4ad72.webp",
    "revision": null
  }, {
    "url": "assets/aistudio/istockphoto-1290327280-612x612_67b4db38.jpg",
    "revision": null
  }, {
    "url": "assets/aistudio/image_fc3056bb.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_d9dc98c_f8c4dc4c.jpg",
    "revision": null
  }, {
    "url": "assets/aistudio/image_7af5c534.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_227bc90b_2d39f6b4.jpg",
    "revision": null
  }, {
    "url": "assets/aistudio/hoja_anotacion_clean.png",
    "revision": null
  }, {
    "url": "assets/aistudio/e5603422-9c97-4db5-a75f-0cba7ac97436_5ba42b42.webp",
    "revision": null
  }, {
    "url": "assets/aistudio/descarga_d43109e1.png",
    "revision": null
  }, {
    "url": "assets/aistudio/descarga_clean.png",
    "revision": null
  }, {
    "url": "assets/aistudio/dd9a02a5-9910-43dc-8392-79c60daca370_c3b97f18.webp",
    "revision": null
  }, {
    "url": "assets/aistudio/composicion_clean.png",
    "revision": null
  }, {
    "url": "assets/aistudio/baf05afc-6a8f-4946-9e08-ea47cb72813f_8d2027da.webp",
    "revision": null
  }, {
    "url": "assets/aistudio/b82adf20-490e-448b-8bdd-d114f0671580_95835138.webp",
    "revision": null
  }, {
    "url": "assets/aistudio/b63a75fb-bfed-4963-bca9-bc32932e5425_3c8d5667.webp",
    "revision": null
  }, {
    "url": "assets/aistudio/b40795fa-7f36-44c8-9511-1924e3c13553_a21bfa1e.webp",
    "revision": null
  }, {
    "url": "assets/aistudio/a937b2a7-983a-4fbf-9738-9ac729693624_6b60ae86.webp",
    "revision": null
  }, {
    "url": "assets/aistudio/Sin_t_tulo_2b5b8c0e.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Gemini_Generated_Image_m2vbqfm2vbqfm2vb_5fbed7fb.jpg",
    "revision": null
  }, {
    "url": "assets/aistudio/Gemini_Generated_Image_6e3ovn6e3ovn6e3o_8c34956a.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Gemini_Generated_Image_60i25460i25460i2_50fc59e8.jpg",
    "revision": null
  }, {
    "url": "assets/aistudio/Gemini_Generated_Image_2n2lb02n2lb02n2l_4451cd02.jpg",
    "revision": null
  }, {
    "url": "assets/aistudio/8175cd4e-205b-4a13-807d-1138b340ff10_2c6bd58d.webp",
    "revision": null
  }, {
    "url": "assets/aistudio/5_d9910eeb.png",
    "revision": null
  }, {
    "url": "assets/aistudio/4_5cd11a05.png",
    "revision": null
  }, {
    "url": "assets/aistudio/448e039a-4346-448e-bac4-7c402d93c479_38f8702f.webp",
    "revision": null
  }, {
    "url": "assets/aistudio/3d34b350-a52d-4cd0-ab6d-ee928ad372ac_4dbbe7ac.webp",
    "revision": null
  }, {
    "url": "assets/aistudio/39659a92-c144-4d26-ad98-434fbff4a9c8_5aa97e6f.webp",
    "revision": null
  }, {
    "url": "assets/aistudio/2_e7832f0e.jpg",
    "revision": null
  }, {
    "url": "assets/aistudio/1_6514ade9.jpg",
    "revision": null
  }, {
    "url": "assets/aistudio/1795992148267_eac24bcc.png",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "4277fca025d4846b4a9b4c47a3453bdf"
  }, {
    "url": "favicon.ico",
    "revision": "3ec0f451ab3978d859def30211dd9fb9"
  }, {
    "url": "pwa-192x192.png",
    "revision": "b93c81be8c8b6ca12239f79dfdd0d2c9"
  }, {
    "url": "pwa-512x512.png",
    "revision": "0c7c20d1e5536db864c9a3f7b57737e7"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "c727ee74824c81602d326e916e5970ef"
  }, {
    "url": "manifest.webmanifest",
    "revision": "331c9d8b4033476eb95146f12e92f012"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));

}));
