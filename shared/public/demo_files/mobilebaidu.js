/*判断是否是移动设备*/
var judgeBaiduHead = (function (){
	if ((navigator.userAgent.match(/(phone|pad|pod|iPhone|iPod|ios|iPad|Android|Mobile|BlackBerry|IEMobile|MQQBrowser|JUC|Fennec|wOSBrowser|BrowserNG|WebOS|Symbian|Windows Phone)/i))) {
		return true;
	}
	else {
		return false;
	}
}());
if(!!judgeBaiduHead){
  document.write('<script type="text/javascript" src="//api.map.baidu.com/api?type=webgl&v=1.0&ak=1Qr50nerwO2BlfqYmCCXTfhy"></script>');
}