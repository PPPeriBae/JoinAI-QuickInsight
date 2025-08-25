// Jeffrey 2015.12.17
/*获取URL协议*/
var thisfoot_protocol = !!location.protocol ? location.protocol+"//" : 'http://';
// 加载代码
var provincesFootJson = [
{"code":100,"name":"北京","href":"https://www.10086.cn/bj","url":"https://shop.10086.cn/mall_100_100.html","abbr":"bj"},
{"code":551,"name":"安徽","href":"https://www.10086.cn/ah","url":"https://shop.10086.cn/mall_551_551.html","abbr":"ah"},
{"code":230,"name":"重庆","href":"https://www.10086.cn/cq","url":"https://shop.10086.cn/mall_230_230.html","abbr":"cq"},
{"code":591,"name":"福建","href":"https://www.10086.cn/fj","url":"https://shop.10086.cn/mall_591_591.html","abbr":"fj"},
{"code":200,"name":"广东","href":"https://www.10086.cn/gd","url":"https://shop.10086.cn/mall_200_200.html","abbr":"gd"},
{"code":771,"name":"广西","href":"https://www.10086.cn/gx","url":"https://shop.10086.cn/mall_771_771.html","abbr":"gx"},
{"code":931,"name":"甘肃","href":"https://www.10086.cn/gs","url":"https://shop.10086.cn/mall_931_931.html","abbr":"gs"},
{"code":851,"name":"贵州","href":"https://www.10086.cn/gz","url":"https://shop.10086.cn/mall_851_851.html","abbr":"gz"},
{"code":311,"name":"河北","href":"https://www.10086.cn/he","url":"https://shop.10086.cn/mall_311_311.html","abbr":"he"},
{"code":371,"name":"河南","href":"https://www.10086.cn/ha","url":"https://shop.10086.cn/mall_371_371.html","abbr":"ha"},
{"code":898,"name":"海南","href":"https://www.10086.cn/hi","url":"https://shop.10086.cn/mall_898_898.html","abbr":"hi"},
{"code":270,"name":"湖北","href":"https://www.10086.cn/hb","url":"https://shop.10086.cn/mall_270_270.html","abbr":"hb"},
{"code":731,"name":"湖南","href":"https://www.10086.cn/hn","url":"https://shop.10086.cn/mall_731_731.html","abbr":"hn"},
{"code":451,"name":"黑龙江","href":"https://www.10086.cn/hl","url":"https://shop.10086.cn/mall_451_451.html","abbr":"hl"},
{"code":431,"name":"吉林","href":"https://www.10086.cn/jl","url":"https://shop.10086.cn/mall_431_431.html","abbr":"jl"},
{"code":250,"name":"江苏","href":"https://www.10086.cn/js","url":"https://shop.10086.cn/mall_250_250.html","abbr":"js"},
{"code":791,"name":"江西","href":"https://www.10086.cn/jx","url":"https://shop.10086.cn/mall_791_791.html","abbr":"jx"},
{"code":240,"name":"辽宁","href":"https://www.10086.cn/ln","url":"https://shop.10086.cn/mall_240_240.html","abbr":"ln"},
{"code":471,"name":"内蒙古","href":"https://www.10086.cn/nm","url":"https://shop.10086.cn/mall_471_471.html","abbr":"nm"},
{"code":951,"name":"宁夏","href":"https://www.10086.cn/nx","url":"https://shop.10086.cn/mall_951_951.html","abbr":"nx"},
{"code":971,"name":"青海","href":"https://www.10086.cn/qh","url":"https://shop.10086.cn/mall_971_971.html","abbr":"qh"},
{"code":210,"name":"上海","href":"https://www.10086.cn/sh","url":"https://shop.10086.cn/mall_210_210.html","abbr":"sh"},
{"code":280,"name":"四川","href":"https://www.10086.cn/sc","url":"https://shop.10086.cn/mall_280_280.html","abbr":"sc"},
{"code":531,"name":"山东","href":"https://www.10086.cn/sd","url":"https://shop.10086.cn/mall_531_531.html","abbr":"sd"},
{"code":351,"name":"山西","href":"https://www.10086.cn/sx","url":"https://shop.10086.cn/mall_351_351.html","abbr":"sx"},
{"code":290,"name":"陕西","href":"https://www.10086.cn/sn","url":"https://shop.10086.cn/mall_290_290.html","abbr":"sn"},
{"code":220,"name":"天津","href":"https://www.10086.cn/tj","url":"https://shop.10086.cn/mall_220_220.html","abbr":"tj"},
{"code":991,"name":"新疆","href":"https://www.10086.cn/xj","url":"https://shop.10086.cn/mall_991_991.html","abbr":"xj"},
{"code":891,"name":"西藏","href":"https://www.10086.cn/xz","url":"https://shop.10086.cn/mall_891_891.html","abbr":"xz"},
{"code":871,"name":"云南","href":"https://www.10086.cn/yn","url":"https://shop.10086.cn/mall_871_871.html","abbr":"yn"},
{"code":571,"name":"浙江","href":"https://www.10086.cn/zj","url":"https://shop.10086.cn/mall_571_571.html","abbr":"zj"}
];

function ghead_getProvince(sim) {
    var rv = null;
    for(var i=0;i<provincesFootJson.length;i++){
        if(provincesFootJson[i].code == sim || provincesFootJson[i].abbr == sim){
            rv = provincesFootJson[i];
            break;
        }
    }
    return rv;
}

function loadHtmlTail() {

	if("undefined" == typeof province || province == null || province.length == 0){
		province = "";
		var thisURL = document.URL;
		var prov_id = 0;
		var pobj = null;
		
		var provinceCode = new Array("bj","gd","sh","tj","cq","ln","js","hb","sc","sn","he","sx","ha","jl","hl","nm","sd","ah","zj","fj","hn","gx","jx","gz","yn","xz","hi","gs","nx","qh","xj");

		for(var i=0;i<provinceCode.length;i++){
			if(thisURL.indexOf("/"+provinceCode[i]+"/") != -1){
				province = provinceCode[i];
				break;
			}
		}

    if (province == null || prov_id == 0) {
        var strCookie = document.cookie;
        var arrCookie = strCookie.split("; ");
        for (var i = 0; i < arrCookie.length; i++) {
            var arr = arrCookie[i].split("=");
            if (2 <= arr.length && "CmLocation" == arr[0]) {
                var strpc = arr[1];
                var arrstrpc = strpc.split("|");
                if (2 <= arrstrpc.length) {
                  pobj = ghead_getProvince(arrstrpc[0]);
                  if (pobj != null) {
                    province = pobj.abbr;
                    prov_id = pobj.code;
            }
                }
                break;
            }
        }
    }
		// 处理不存在的省份cookie
		if (province != null && 0 < province.length) {
			var matchingprovince = false;
			for(var i=0;i<provinceCode.length;i++){
				if(province == provinceCode[i]) {
					matchingprovince = true;
					break;
				}
			}
			if (matchingprovince == false) {
				province = "bj";
			}
		}

		if(!province){
			province = "bj";
		}
	}
	
	var tailScript = document.createElement("script");
	tailScript.setAttribute("type", "text/javascript");
	tailScript.setAttribute("charset", "UTF-8");
	
  /*if(!!judgeMTFeet){
    document.getElementById("tail").setAttribute("style","clear:both;padding-top:1rem;");
  }
  else{
    document.getElementById("tail").setAttribute("style","clear:both;padding-top:20px;");
  }*/
  document.getElementById("tail").setAttribute("style","clear:both;");
	document.getElementById("tail").id = province + "_tail";
	tailScript.setAttribute("src", "/"+province + "_tail/" + province + "_tail_tailH5.js");
	
	var head = document.getElementsByTagName("head");
	if (head.length){
		head[0].appendChild(tailScript);
	} else {
		document.documentElement.appendChild(tailScript);
	}
}

//无障碍引用
function addWza(){
	var wzaScript = document.createElement("script");
	wzaScript.setAttribute("type", "text/javascript");
	wzaScript.setAttribute("src", "/wzanew/aria.js?appid=e4634471b17a7f059a81d47613d67632");
	document.body.appendChild(wzaScript);
}

/*判断是否是移动设备*/
var judgeMTFeet = (function (){
	if ((navigator.userAgent.match(/(phone|pad|pod|iPhone|iPod|ios|iPad|Android|Mobile|BlackBerry|IEMobile|MQQBrowser|JUC|Fennec|wOSBrowser|BrowserNG|WebOS|Symbian|Windows Phone)/i))) {
		return true;
	}
	else {
		return false;
	}
}());

$(document).ready(function(){
	if(0 > navigator.userAgent.toLowerCase().indexOf("cmblife")){
		loadHtmlTail();
	}
	
	addWza();
	
  var tail_pathname = location.pathname.toLowerCase();
	if(!judgeMTFeet && (tail_pathname.indexOf("/roaming/") < 0 && tail_pathname.indexOf("/support/service/events/") < 0 && tail_pathname.indexOf("/fee/") < 0 && tail_pathname.indexOf("/kdzq/") < 0 &&  tail_pathname.indexOf("/aboutus/news/") < 0 && tail_pathname.indexOf("/aboutus/100year/") < 0 && tail_pathname.indexOf("/5g/") < 0 && tail_pathname.indexOf("/index/"+ province +"") != 0 && tail_pathname.indexOf("/index/"+ province +"") != 1 && tail_pathname.indexOf("//"+ province +"_head/") != 0 && tail_pathname.indexOf("//"+ province +"_head/") != 1 && tail_pathname.indexOf("/"+ province +"_head/") != 0 && tail_pathname.indexOf("/"+ province +"_head/") != 1)){		
		$("body").children().wrapAll('<div class="width1400 indexContent" style="width: 100%;"></div>');
	}
});

//对单点URL处理
$(function(){
  //处理单独URL链接针对#
  function ssoLinkHref(ssohref,tokenname,ssotoken){
    var dealhref = '';
    var ssohrefbef = '';
    var ssohrefend = '';
    var ssohrefarr = ssohref.split('/');
    var ssohreflast = ssohrefarr[ssohrefarr.length-1];
    if(ssohreflast.indexOf('#')>=0){
      var hashwz = ssohref.lastIndexOf('#');
      ssohrefbef = ssohref.substring(0,hashwz);
      ssohrefend = ssohref.substring(hashwz);
      dealhref += ssohrefbef.indexOf('?')>=0 ? ssohrefbef+'&'+tokenname+'='+ssotoken : ssohrefbef+'?'+tokenname+'='+ssotoken;
      dealhref += ssohrefend;
    }
    else{
      dealhref += ssohref.indexOf('?')>=0 ? ssohref+'&'+tokenname+'='+ssotoken : ssohref+'?'+tokenname+'='+ssotoken;
    }
    return dealhref;
  }

  //单点URL跳转
  //ssohref：链接; sourceid：系统ID; tokenname：token名称; ifwindow：是否新窗口打开页面
  function ssoJumpHref(ssohref,sourceid,tokenname,ifwindow){
    if(!ssohref){
      return;
    }
    if(!!sourceid && !!tokenname){
      var ifsucgettoken = false;
      var curtime = (new Date).getTime();
      var url = thisfoot_protocol+"www1.10086.cn/web-Center/authCenter/getToken.do";
      var secret = getSecret();
      var version = getVersion();
      var timestamp = curtime;
      var digest = getDigest(curtime,secret);
      var conversationId = getConversationId(curtime);
      var json  = {};
      json["serviceName"] = "getToken";
      var header = {};
      header["version"] = version;
      header["timestamp"] = timestamp;
      header["digest"] = digest;
      header["conversationId"] = conversationId;
      if (typeof(ie89) != "undefined") {
        header["ie89"] = ie89;
        header["key4IE89"] = key4IE89;
      }
      json["header"] = header;
      var data = {};
      data["targetSourceId"] = sourceid;
      json["data"] = data; 
      $.ajax({
        type : "POST",
        url : url,
        async : true,
        xhrFields:{
          withCredentials:true
        },
        crossDomain:true,
        data : {requestJson : JSON.stringify(json)},
        success : function(rs) {
          var result = JSON.parse(rs); 
          if (result.responseCode == "0000") {
            var resData = result.data;
            if(!!resData && !!resData.token){
              ifsucgettoken = true;
              var ssotoken = resData.token;
              var newGoUrl = ssoLinkHref(ssohref,tokenname,ssotoken);
              if(!!ifwindow && !judgeMTFeet){
                window.open(newGoUrl);
              }
              else{
                window.location.href = newGoUrl;
              }
            }
          }
        },
        error : function(){
        },
        complete : function(){
          if(!ifsucgettoken){ 
            if(!!ifwindow && !judgeMTFeet){
              window.open(ssohref);
            }
            else{
              window.location.href = ssohref;
            }
          }
        }
      });
    }
    else{
      if(!!ifwindow && !judgeMTFeet){
        window.open(ssohref);
      }
      else{
        window.location.href = ssohref;
      }
    }
  }
  $('body').delegate('a[ssohref]','click',function(){
    if(!!$(this).attr('ssohref')){
      if(!!$(this).attr('sourceid') && !!$(this).attr('tokenname')){
        if(!!$(this).attr('ifwindow') || (!!$(this).attr('target') && $(this).attr('target') == '_blank')){
          if(!!$(this).attr('target') && $(this).attr('target') == '_blank'){
            $(this).removeAttr('target').attr('ifwindow','1');
          }
          ssoJumpHref($(this).attr('ssohref'),$(this).attr('sourceid'),$(this).attr('tokenname'),true);
        }
        else{
          ssoJumpHref($(this).attr('ssohref'),$(this).attr('sourceid'),$(this).attr('tokenname'));
        }
      }
      else{
        ssoJumpHref($(this).attr('ssohref'));
      }
    }
  });
  
  $(window).on('load',function(){
    $('a[ssohref]').each(function(){
      if(!!$(this).attr('target') && $(this).attr('target') == '_blank'){
        $(this).removeAttr('target').attr('ifwindow','1');
      }
    });
  });
})

