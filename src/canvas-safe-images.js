/* Request readable image data even when the preview redirects an asset to another origin.
   CORS must be selected BEFORE src; changing it after load cannot clean a canvas. */
(function(root){'use strict';
 if(root.CanvasSafeImages)return;
 const NativeImage=root.Image;
 class CanvasImage extends NativeImage{
  constructor(...args){super(...args);this.crossOrigin='anonymous';}
 }
 root.Image=CanvasImage;
 root.CanvasSafeImages=Object.freeze({enabled:true});
})(window);
