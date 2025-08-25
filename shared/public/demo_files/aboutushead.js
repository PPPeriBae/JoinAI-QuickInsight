//获取URL协议
var this_protocol = !!location.protocol ? location.protocol+"//" : 'http://';
//联想词接口执行标识

/*判断是否是移动设备*/
var judgeMTHead = (function (){
	if ((navigator.userAgent.match(/(phone|pad|pod|iPhone|iPod|ios|iPad|Android|Mobile|BlackBerry|IEMobile|MQQBrowser|JUC|Fennec|wOSBrowser|BrowserNG|WebOS|Symbian|Windows Phone)/i))) {
		return true;
	}
	else {
		return false;
	}
}());

var hdFlag = !!judgeMTHead ? 'M' : 'C';

/*动态添加ie8 ie9兼容代码*/
if(!judgeMTHead){
	$("head").append('<!--[if lte IE 9]><script src=\"/js10086/jquery.xdomainrequest.min.js\"></script><script>var ie89 = "true";var key4IE89 = getCookie("key4IE89") || "";</script><![endif]-->');
}

//获取url中的参数
function getWwwUrlParam(name) {
	var reg = new RegExp("(^|&)"/ + name + "=([^&]*)(&|$)"); //构造一个含有目标参数的正则表达式对象
	var r = window.location.search.substr(1).match(reg); //匹配目标参数
	if (r != null) {
		return r[2];
	} else {
		return null;
	}
}
//获取TOKEN拉登录
var tokenVal = !!getWwwUrlParam('ssoToken') ? getWwwUrlParam('ssoToken') : '';

//删除URL中的某个参数
function funcUrlDel(csname){
  var local_href = location.href;
  if(local_href.indexOf('?')>=0){
    var local_before = local_href.substring(0,local_href.indexOf('?'));
    var local_cs = getWwwUrlParam(csname);
    var local_search = location.search;
    var local_hash = location.hash;
    local_search = local_search.replace(new RegExp('[?|&]'+csname+'='+local_cs,'gm'),'')
    if(local_search.substring(0,1)=='&'){
      local_search = '?'+local_search.substring(1);
    }
    local_href = local_before + local_search + local_hash;
  }
  return local_href;
}

//过滤敏感词
function checkValHead(data){
  var reg = /([`\\,\.'"\-\=\<\>\[\]\)\(\&\#\;\+\@\$\%\!\?]|\bor\b|\band\b|\bnot\b|\bdeclare\b|\balert\b|\binsert\b|\bdelete\b|\bupdate\b|\badd\b|\balter\b|\bselect\b|\bunion\b|\bas\b|\bprocedure\b|\blimit\b|\border by\b|\bgroup by\b|\bfrom\b|\bwhere\b|\basc\b|\bdesc\b|\bdistinct\b|\bhaving\b|\btruncate\b|\breplace\b|\blike\b|\bprint\b|\bexec\b|\bxp_\b|\bsp_\b|\bcmd\b|\bshutdown\b|\bldapsearch\b|\bls\b|\bcd\b|\bpwd\b|\bmkdir\b|\brmdir\b|\brm\b|\bcp\b|\bmv\b|\bcat\b|\bmore\b|\bless\b|\bhead\b|\btail\b|\bgrep\b|\bfind\b|\bchmod\b|\bchown\b|\bps\b|\bkill\b|\btop\b|\bdf\b|\bdu\b|\btar\b|\bgzip\b|\bgunzip\b|\bping\b|\bifconfig\b|\bip\b|\bnetstat\b|\bssh\b|\bscp\b|\becho\b|\bman\b|\bsysteminfo)/g;
  var val = $(data).val();
  var result = val.match(reg);
  if(!!result && result.length > 0){
    val = val.replace(reg,"");
    $(data).val(val);
  }
  return val;
}

function noHeadLoginDeal(ifssojump,pobj,cobj,backUrl,channelId){
  if(!!ifssojump){
    window.location.href = "https://login.10086.cn/SSOCheck.action?channelID=" + channelId + "&backUrl=" + encodeURIComponent(backUrl);
  }
  else{
    $("#head_login").html("<a>登录</a>").show();
    $("#head_login a").click(function(){if(typeof(_tag)!= 'undefined'){_tag.dcsMultiTrack('WT.event','ABOUTUS_TOP_'+hdFlag+'_UP_LOGIN_T_'+ cobj.prov_id + '|' + cobj.city_id);}});
    $("#head_login a").attr("href","https://login.10086.cn/html/login/login.html?channelID=" + channelId + "&backUrl=" + encodeURIComponent(backUrl)+"");
  }
}

//token验证
function checkToken(ifssojump,pobj,cobj,backUrl,channelId){
   var ifsuctoken = false;
   if(!!tokenVal && $.trim(tokenVal).length > 0){
      var curtime = (new Date).getTime();
      var url = this_protocol+"www1.10086.cn/web-Center/authCenter/validateToken.do";
      var secret = getSecret();
      var version = getVersion();
      var timestamp = curtime;
      var digest = getDigest(curtime,secret);
      var conversationId = getConversationId(curtime);
      var json  = {};
      json["serviceName"] = "validateToken";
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
      data["token"] = tokenVal;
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
            if(!!resData && resData.isLogin == 1){ 
              //已登录
              ifsuctoken = true;
              var ssoUrl = resData.ssoUrl;
              var newUrl = funcUrlDel('ssoToken');
              ssoUrl = ssoUrl.indexOf('?')>=0 ? ssoUrl+'&backUrl='+newUrl : ssoUrl+'?backUrl='+newUrl;
              window.location.href = ssoUrl;
            }
          }
        },
        complete : function(){
          if(!ifsuctoken){
            noHeadLoginDeal(ifssojump,pobj,cobj,backUrl,channelId);
          }
        }
      });
   }
   else{
     noHeadLoginDeal(ifssojump,pobj,cobj,backUrl,channelId);
   }
}

//处理单独URL链接针对#
function ssoHeadLinkHref(ssohref,tokenname,ssotoken){
  var dealhref = '';
  var ssohrefbef = '';
  var ssohrefend = '';
  if(ssohref.indexOf('#')>=0){
    var hashwz = ssohref.indexOf('#');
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
function ssoHeadJumpHref(ssohref,sourceid,tokenname,ifwindow){
  if(!ssohref){
    return;
  }
  if(!!sourceid && !!tokenname){
    var ifsucgettoken = false;
    var curtime = (new Date).getTime();
    var url = this_protocol+"www1.10086.cn/web-Center/authCenter/getToken.do";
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
            var newGoUrl = ssoHeadLinkHref(ssohref,tokenname,ssotoken);
            if(!!ifwindow){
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
          if(!!ifwindow){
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
    if(!!ifwindow){
      window.open(ssohref);
    }
    else{
      window.location.href = ssohref;
    }
  }
}

//点击TOKEN的A标签
function goHrefDealToken($obj){
  if(!!$obj.attr('ssohref')){
    if(!!$obj.attr('sourceid') && !!$obj.attr('tokenname')){
      if(!!$obj.attr('ifwindow') || (!!$obj.attr('target') && $obj.attr('target') == '_blank')){
        if(!!$obj.attr('target') && $obj.attr('target') == '_blank'){
          $obj.removeAttr('target').attr('ifwindow','1');
        }
        ssoHeadJumpHref($obj.attr('ssohref'),$obj.attr('sourceid'),$obj.attr('tokenname'),true);
      }
      else{
        ssoHeadJumpHref($obj.attr('ssohref'),$obj.attr('sourceid'),$obj.attr('tokenname'));
      }
    }
    else{
      ssoHeadJumpHref($obj.attr('ssohref'));
    }
  }
}

var provincesJson = [
{"code":100,"name":"北京","href":"http://www.10086.cn/bj","url":"http://shop.10086.cn/mall_100_100.html","abbr":"bj"},
{"code":551,"name":"安徽","href":"http://www.10086.cn/ah","url":"http://shop.10086.cn/mall_551_551.html","abbr":"ah"},
{"code":230,"name":"重庆","href":"http://www.10086.cn/cq","url":"http://shop.10086.cn/mall_230_230.html","abbr":"cq"},
{"code":591,"name":"福建","href":"http://www.10086.cn/fj","url":"http://shop.10086.cn/mall_591_591.html","abbr":"fj"},
{"code":200,"name":"广东","href":"http://www.10086.cn/gd","url":"http://shop.10086.cn/mall_200_200.html","abbr":"gd"},
{"code":771,"name":"广西","href":"http://www.10086.cn/gx","url":"http://shop.10086.cn/mall_771_771.html","abbr":"gx"},
{"code":931,"name":"甘肃","href":"http://www.10086.cn/gs","url":"http://shop.10086.cn/mall_931_931.html","abbr":"gs"},
{"code":851,"name":"贵州","href":"http://www.10086.cn/gz","url":"http://shop.10086.cn/mall_851_851.html","abbr":"gz"},
{"code":311,"name":"河北","href":"http://www.10086.cn/he","url":"http://shop.10086.cn/mall_311_311.html","abbr":"he"},
{"code":371,"name":"河南","href":"http://www.10086.cn/ha","url":"http://shop.10086.cn/mall_371_371.html","abbr":"ha"},
{"code":898,"name":"海南","href":"http://www.10086.cn/hi","url":"http://shop.10086.cn/mall_898_898.html","abbr":"hi"},
{"code":270,"name":"湖北","href":"http://www.10086.cn/hb","url":"http://shop.10086.cn/mall_270_270.html","abbr":"hb"},
{"code":731,"name":"湖南","href":"http://www.10086.cn/hn","url":"http://shop.10086.cn/mall_731_731.html","abbr":"hn"},
{"code":451,"name":"黑龙江","href":"http://www.10086.cn/hl","url":"http://shop.10086.cn/mall_451_451.html","abbr":"hl"},
{"code":431,"name":"吉林","href":"http://www.10086.cn/jl","url":"http://shop.10086.cn/mall_431_431.html","abbr":"jl"},
{"code":250,"name":"江苏","href":"http://www.10086.cn/js","url":"http://shop.10086.cn/mall_250_250.html","abbr":"js"},
{"code":791,"name":"江西","href":"http://www.10086.cn/jx","url":"http://shop.10086.cn/mall_791_791.html","abbr":"jx"},
{"code":240,"name":"辽宁","href":"http://www.10086.cn/ln","url":"http://shop.10086.cn/mall_240_240.html","abbr":"ln"},
{"code":471,"name":"内蒙古","href":"http://www.10086.cn/nm","url":"http://shop.10086.cn/mall_471_471.html","abbr":"nm"},
{"code":951,"name":"宁夏","href":"http://www.10086.cn/nx","url":"http://shop.10086.cn/mall_951_951.html","abbr":"nx"},
{"code":971,"name":"青海","href":"http://www.10086.cn/qh","url":"http://shop.10086.cn/mall_971_971.html","abbr":"qh"},
{"code":210,"name":"上海","href":"http://www.10086.cn/sh","url":"http://shop.10086.cn/mall_210_210.html","abbr":"sh"},
{"code":280,"name":"四川","href":"http://www.10086.cn/sc","url":"http://shop.10086.cn/mall_280_280.html","abbr":"sc"},
{"code":531,"name":"山东","href":"http://www.10086.cn/sd","url":"http://shop.10086.cn/mall_531_531.html","abbr":"sd"},
{"code":351,"name":"山西","href":"http://www.10086.cn/sx","url":"http://shop.10086.cn/mall_351_351.html","abbr":"sx"},
{"code":290,"name":"陕西","href":"http://www.10086.cn/sn","url":"http://shop.10086.cn/mall_290_290.html","abbr":"sn"},
{"code":220,"name":"天津","href":"http://www.10086.cn/tj","url":"http://shop.10086.cn/mall_220_220.html","abbr":"tj"},
{"code":991,"name":"新疆","href":"http://www.10086.cn/xj","url":"http://shop.10086.cn/mall_991_991.html","abbr":"xj"},
{"code":891,"name":"西藏","href":"http://www.10086.cn/xz","url":"http://shop.10086.cn/mall_891_891.html","abbr":"xz"},
{"code":871,"name":"云南","href":"http://www.10086.cn/yn","url":"http://shop.10086.cn/mall_871_871.html","abbr":"yn"},
{"code":571,"name":"浙江","href":"http://www.10086.cn/zj","url":"http://shop.10086.cn/mall_571_571.html","abbr":"zj"}
];

var citiesJson = [
{"city_id":100,"city_id_district":1000010,"city_name":"北京","prov_id":100},
{"city_id":200,"city_id_district":1000020,"city_name":"广州","prov_id":200},
{"city_id":660,"city_id_district":1000660,"city_name":"汕尾","prov_id":200},
{"city_id":662,"city_id_district":1000662,"city_name":"阳江","prov_id":200},
{"city_id":663,"city_id_district":1000663,"city_name":"揭阳","prov_id":200},
{"city_id":668,"city_id_district":1000668,"city_name":"茂名","prov_id":200},
{"city_id":750,"city_id_district":1000750,"city_name":"江门","prov_id":200},
{"city_id":751,"city_id_district":1000751,"city_name":"韶关","prov_id":200},
{"city_id":752,"city_id_district":1000752,"city_name":"惠州","prov_id":200},
{"city_id":753,"city_id_district":1000753,"city_name":"梅州","prov_id":200},
{"city_id":754,"city_id_district":1000754,"city_name":"汕头","prov_id":200},
{"city_id":755,"city_id_district":1000755,"city_name":"深圳","prov_id":200},
{"city_id":756,"city_id_district":1000756,"city_name":"珠海","prov_id":200},
{"city_id":757,"city_id_district":1000757,"city_name":"佛山","prov_id":200},
{"city_id":758,"city_id_district":1000758,"city_name":"肇庆","prov_id":200},
{"city_id":759,"city_id_district":1000759,"city_name":"湛江","prov_id":200},
{"city_id":760,"city_id_district":1000760,"city_name":"中山","prov_id":200},
{"city_id":762,"city_id_district":1000762,"city_name":"河源","prov_id":200},
{"city_id":763,"city_id_district":1000763,"city_name":"清远","prov_id":200},
{"city_id":766,"city_id_district":1000766,"city_name":"云浮","prov_id":200},
{"city_id":768,"city_id_district":1000768,"city_name":"潮州","prov_id":200},
{"city_id":769,"city_id_district":1000769,"city_name":"东莞","prov_id":200},
{"city_id":210,"city_id_district":1000021,"city_name":"上海","prov_id":210},
{"city_id":220,"city_id_district":1000022,"city_name":"天津","prov_id":220},
{"city_id":230,"city_id_district":1000023,"city_name":"重庆","prov_id":230},
{"city_id":240,"city_id_district":1000024,"city_name":"沈阳","prov_id":240},
{"city_id":410,"city_id_district":1000410,"city_name":"铁岭","prov_id":240},
{"city_id":411,"city_id_district":1000411,"city_name":"大连","prov_id":240},
{"city_id":412,"city_id_district":1000412,"city_name":"鞍山","prov_id":240},
{"city_id":413,"city_id_district":1000413,"city_name":"抚顺","prov_id":240},
{"city_id":414,"city_id_district":1000414,"city_name":"本溪","prov_id":240},
{"city_id":415,"city_id_district":1000415,"city_name":"丹东","prov_id":240},
{"city_id":416,"city_id_district":1000416,"city_name":"锦州","prov_id":240},
{"city_id":417,"city_id_district":1000417,"city_name":"营口","prov_id":240},
{"city_id":418,"city_id_district":1000418,"city_name":"阜新","prov_id":240},
{"city_id":419,"city_id_district":1000419,"city_name":"辽阳","prov_id":240},
{"city_id":421,"city_id_district":1000421,"city_name":"朝阳","prov_id":240},
{"city_id":427,"city_id_district":1000427,"city_name":"盘锦","prov_id":240},
{"city_id":429,"city_id_district":1000429,"city_name":"葫芦岛","prov_id":240},
{"city_id":250,"city_id_district":1000025,"city_name":"南京","prov_id":250},
{"city_id":510,"city_id_district":1000510,"city_name":"无锡","prov_id":250},
{"city_id":511,"city_id_district":1000511,"city_name":"镇江","prov_id":250},
{"city_id":512,"city_id_district":1000512,"city_name":"苏州","prov_id":250},
{"city_id":513,"city_id_district":1000513,"city_name":"南通","prov_id":250},
{"city_id":514,"city_id_district":1000514,"city_name":"扬州","prov_id":250},
{"city_id":515,"city_id_district":1000515,"city_name":"盐城","prov_id":250},
{"city_id":516,"city_id_district":1000516,"city_name":"徐州","prov_id":250},
{"city_id":517,"city_id_district":1000517,"city_name":"淮安","prov_id":250},
{"city_id":518,"city_id_district":1000518,"city_name":"连云港","prov_id":250},
{"city_id":519,"city_id_district":1000519,"city_name":"常州","prov_id":250},
{"city_id":527,"city_id_district":1000527,"city_name":"宿迁","prov_id":250},
{"city_id":523,"city_id_district":1000523,"city_name":"泰州","prov_id":250},
{"city_id":270,"city_id_district":1000027,"city_name":"武汉","prov_id":270},
{"city_id":710,"city_id_district":1000710,"city_name":"襄阳","prov_id":270},
{"city_id":711,"city_id_district":1000711,"city_name":"鄂州","prov_id":270},
{"city_id":712,"city_id_district":1000712,"city_name":"孝感","prov_id":270},
{"city_id":713,"city_id_district":1000713,"city_name":"黄冈","prov_id":270},
{"city_id":714,"city_id_district":1000714,"city_name":"黄石","prov_id":270},
{"city_id":715,"city_id_district":1000715,"city_name":"咸宁","prov_id":270},
{"city_id":716,"city_id_district":1000716,"city_name":"荆州","prov_id":270},
{"city_id":717,"city_id_district":1000717,"city_name":"宜昌","prov_id":270},
{"city_id":718,"city_id_district":1000718,"city_name":"恩施州","prov_id":270},
{"city_id":719,"city_id_district":1000719,"city_name":"十堰","prov_id":270},
{"city_id":722,"city_id_district":1000722,"city_name":"随州","prov_id":270},
{"city_id":724,"city_id_district":1000724,"city_name":"荆门","prov_id":270},
{"city_id":728,"city_id_district":1000728,"city_name":"仙桃","prov_id":270},
{"city_id":725,"city_id_district":1000725,"city_name":"潜江市","prov_id":270},
{"city_id":726,"city_id_district":1000726,"city_name":"天门市","prov_id":270},
{"city_id":280,"city_id_district":1000028,"city_name":"成都","prov_id":280},
{"city_id":812,"city_id_district":1000812,"city_name":"攀枝花","prov_id":280},
{"city_id":813,"city_id_district":1000813,"city_name":"自贡","prov_id":280},
{"city_id":816,"city_id_district":1000816,"city_name":"绵阳","prov_id":280},
{"city_id":817,"city_id_district":1000817,"city_name":"南充","prov_id":280},
{"city_id":818,"city_id_district":1000818,"city_name":"达州","prov_id":280},
{"city_id":825,"city_id_district":1000825,"city_name":"遂宁","prov_id":280},
{"city_id":826,"city_id_district":1000826,"city_name":"广安","prov_id":280},
{"city_id":827,"city_id_district":1000827,"city_name":"巴中","prov_id":280},
{"city_id":830,"city_id_district":1000830,"city_name":"泸州","prov_id":280},
{"city_id":831,"city_id_district":1000831,"city_name":"宜宾","prov_id":280},
{"city_id":832,"city_id_district":1000832,"city_name":"内江","prov_id":280},
{"city_id":833,"city_id_district":1000833,"city_name":"乐山","prov_id":280},
{"city_id":834,"city_id_district":1000834,"city_name":"凉山彝族自治州","prov_id":280},
{"city_id":835,"city_id_district":1000835,"city_name":"雅安","prov_id":280},
{"city_id":836,"city_id_district":1000836,"city_name":"甘孜藏族自治州","prov_id":280},
{"city_id":837,"city_id_district":1000837,"city_name":"阿坝藏族羌族自治州","prov_id":280},
{"city_id":838,"city_id_district":1000838,"city_name":"德阳","prov_id":280},
{"city_id":839,"city_id_district":1000839,"city_name":"广元","prov_id":280},
{"city_id":840,"city_id_district":1000840,"city_name":"资阳","prov_id":280},
{"city_id":841,"city_id_district":1000841,"city_name":"眉山","prov_id":280},
{"city_id":290,"city_id_district":1000029,"city_name":"西安","prov_id":290},
{"city_id":911,"city_id_district":1000911,"city_name":"延安","prov_id":290},
{"city_id":912,"city_id_district":1000912,"city_name":"榆林","prov_id":290},
{"city_id":913,"city_id_district":1000913,"city_name":"渭南","prov_id":290},
{"city_id":914,"city_id_district":1000914,"city_name":"商洛","prov_id":290},
{"city_id":915,"city_id_district":1000915,"city_name":"安康","prov_id":290},
{"city_id":916,"city_id_district":1000916,"city_name":"汉中","prov_id":290},
{"city_id":917,"city_id_district":1000917,"city_name":"宝鸡","prov_id":290},
{"city_id":919,"city_id_district":1000919,"city_name":"铜川","prov_id":290},
{"city_id":910,"city_id_district":1000910,"city_name":"咸阳","prov_id":290},
{"city_id":311,"city_id_district":1000311,"city_name":"石家庄","prov_id":311},
{"city_id":310,"city_id_district":1000310,"city_name":"邯郸","prov_id":311},
{"city_id":312,"city_id_district":1000312,"city_name":"保定","prov_id":311},
{"city_id":313,"city_id_district":1000313,"city_name":"张家口","prov_id":311},
{"city_id":314,"city_id_district":1000314,"city_name":"承德","prov_id":311},
{"city_id":315,"city_id_district":1000315,"city_name":"唐山","prov_id":311},
{"city_id":316,"city_id_district":1000316,"city_name":"廊坊","prov_id":311},
{"city_id":317,"city_id_district":1000317,"city_name":"沧州","prov_id":311},
{"city_id":318,"city_id_district":1000318,"city_name":"衡水","prov_id":311},
{"city_id":319,"city_id_district":1000319,"city_name":"邢台","prov_id":311},
{"city_id":335,"city_id_district":1000335,"city_name":"秦皇岛","prov_id":311},
{"city_id":336,"city_id_district":1000336,"city_name":"雄安新区","prov_id":311},
{"city_id":351,"city_id_district":1000351,"city_name":"太原","prov_id":351},
{"city_id":349,"city_id_district":1000349,"city_name":"朔州","prov_id":351},
{"city_id":350,"city_id_district":1000350,"city_name":"忻州","prov_id":351},
{"city_id":352,"city_id_district":1000352,"city_name":"大同","prov_id":351},
{"city_id":353,"city_id_district":1000353,"city_name":"阳泉","prov_id":351},
{"city_id":354,"city_id_district":1000354,"city_name":"晋中","prov_id":351},
{"city_id":355,"city_id_district":1000355,"city_name":"长治","prov_id":351},
{"city_id":356,"city_id_district":1000356,"city_name":"晋城","prov_id":351},
{"city_id":357,"city_id_district":1000357,"city_name":"临汾","prov_id":351},
{"city_id":358,"city_id_district":1000358,"city_name":"吕梁","prov_id":351},
{"city_id":359,"city_id_district":1000359,"city_name":"运城","prov_id":351},
{"city_id":371,"city_id_district":1000371,"city_name":"郑州","prov_id":371},
{"city_id":370,"city_id_district":1000370,"city_name":"商丘","prov_id":371},
{"city_id":372,"city_id_district":1000372,"city_name":"安阳","prov_id":371},
{"city_id":373,"city_id_district":1000373,"city_name":"新乡","prov_id":371},
{"city_id":374,"city_id_district":1000374,"city_name":"许昌","prov_id":371},
{"city_id":375,"city_id_district":1000375,"city_name":"平顶山","prov_id":371},
{"city_id":376,"city_id_district":1000376,"city_name":"信阳","prov_id":371},
{"city_id":377,"city_id_district":1000377,"city_name":"南阳","prov_id":371},
{"city_id":378,"city_id_district":1000378,"city_name":"开封","prov_id":371},
{"city_id":379,"city_id_district":1000379,"city_name":"洛阳","prov_id":371},
{"city_id":391,"city_id_district":1000391,"city_name":"焦作","prov_id":371},
{"city_id":392,"city_id_district":1000392,"city_name":"鹤壁","prov_id":371},
{"city_id":393,"city_id_district":1000393,"city_name":"濮阳","prov_id":371},
{"city_id":394,"city_id_district":1000394,"city_name":"周口","prov_id":371},
{"city_id":395,"city_id_district":1000395,"city_name":"漯河","prov_id":371},
{"city_id":396,"city_id_district":1000396,"city_name":"驻马店","prov_id":371},
{"city_id":397,"city_id_district":1000397,"city_name":"济源市","prov_id":371},
{"city_id":398,"city_id_district":1000398,"city_name":"三门峡","prov_id":371},
{"city_id":431,"city_id_district":1000431,"city_name":"长春","prov_id":431},
{"city_id":432,"city_id_district":1000432,"city_name":"吉林","prov_id":431},
{"city_id":433,"city_id_district":1000433,"city_name":"延边朝鲜族自治州","prov_id":431},
{"city_id":434,"city_id_district":1000434,"city_name":"四平","prov_id":431},
{"city_id":435,"city_id_district":1000435,"city_name":"通化","prov_id":431},
{"city_id":436,"city_id_district":1000436,"city_name":"白城","prov_id":431},
{"city_id":437,"city_id_district":1000437,"city_name":"辽源","prov_id":431},
{"city_id":438,"city_id_district":1000438,"city_name":"松原","prov_id":431},
{"city_id":439,"city_id_district":1000439,"city_name":"白山","prov_id":431},
{"city_id":451,"city_id_district":1000451,"city_name":"哈尔滨","prov_id":451},
{"city_id":452,"city_id_district":1000452,"city_name":"齐齐哈尔","prov_id":451},
{"city_id":453,"city_id_district":1000453,"city_name":"牡丹江","prov_id":451},
{"city_id":454,"city_id_district":1000454,"city_name":"佳木斯","prov_id":451},
{"city_id":455,"city_id_district":1000455,"city_name":"绥化","prov_id":451},
{"city_id":456,"city_id_district":1000456,"city_name":"黑河","prov_id":451},
{"city_id":457,"city_id_district":1000457,"city_name":"大兴安岭","prov_id":451},
{"city_id":458,"city_id_district":1000458,"city_name":"伊春","prov_id":451},
{"city_id":459,"city_id_district":1000459,"city_name":"大庆","prov_id":451},
{"city_id":464,"city_id_district":1000464,"city_name":"七台河","prov_id":451},
{"city_id":467,"city_id_district":1000467,"city_name":"鸡西","prov_id":451},
{"city_id":468,"city_id_district":1000468,"city_name":"鹤岗","prov_id":451},
{"city_id":469,"city_id_district":1000469,"city_name":"双鸭山","prov_id":451},
{"city_id":471,"city_id_district":1000471,"city_name":"呼和浩特","prov_id":471},
{"city_id":470,"city_id_district":1000470,"city_name":"呼伦贝尔","prov_id":471},
{"city_id":472,"city_id_district":1000472,"city_name":"包头","prov_id":471},
{"city_id":473,"city_id_district":1000473,"city_name":"乌海","prov_id":471},
{"city_id":474,"city_id_district":1000474,"city_name":"乌兰察布","prov_id":471},
{"city_id":475,"city_id_district":1000475,"city_name":"通辽","prov_id":471},
{"city_id":476,"city_id_district":1000476,"city_name":"赤峰","prov_id":471},
{"city_id":477,"city_id_district":1000477,"city_name":"鄂尔多斯","prov_id":471},
{"city_id":478,"city_id_district":1000478,"city_name":"巴彦淖尔","prov_id":471},
{"city_id":479,"city_id_district":1000479,"city_name":"锡林郭勒盟","prov_id":471},
{"city_id":482,"city_id_district":1000482,"city_name":"兴安盟","prov_id":471},
{"city_id":483,"city_id_district":1000483,"city_name":"阿拉善盟","prov_id":471},
{"city_id":531,"city_id_district":1000531,"city_name":"济南","prov_id":531},
{"city_id":530,"city_id_district":1000530,"city_name":"菏泽","prov_id":531},
{"city_id":532,"city_id_district":1000532,"city_name":"青岛","prov_id":531},
{"city_id":533,"city_id_district":1000533,"city_name":"淄博","prov_id":531},
{"city_id":534,"city_id_district":1000534,"city_name":"德州","prov_id":531},
{"city_id":535,"city_id_district":1000535,"city_name":"烟台","prov_id":531},
{"city_id":536,"city_id_district":1000536,"city_name":"潍坊","prov_id":531},
{"city_id":537,"city_id_district":1000537,"city_name":"济宁","prov_id":531},
{"city_id":538,"city_id_district":1000538,"city_name":"泰安","prov_id":531},
{"city_id":539,"city_id_district":1000539,"city_name":"临沂","prov_id":531},
{"city_id":543,"city_id_district":1000543,"city_name":"滨州","prov_id":531},
{"city_id":546,"city_id_district":1000546,"city_name":"东营","prov_id":531},
{"city_id":631,"city_id_district":1000631,"city_name":"威海","prov_id":531},
{"city_id":632,"city_id_district":1000632,"city_name":"枣庄","prov_id":531},
{"city_id":633,"city_id_district":1000633,"city_name":"日照","prov_id":531},
{"city_id":635,"city_id_district":1000635,"city_name":"聊城","prov_id":531},
{"city_id":551,"city_id_district":1000551,"city_name":"合肥","prov_id":551},
{"city_id":550,"city_id_district":1000550,"city_name":"滁州","prov_id":551},
{"city_id":552,"city_id_district":1000552,"city_name":"蚌埠","prov_id":551},
{"city_id":553,"city_id_district":1000553,"city_name":"芜湖","prov_id":551},
{"city_id":554,"city_id_district":1000554,"city_name":"淮南","prov_id":551},
{"city_id":555,"city_id_district":1000555,"city_name":"马鞍山","prov_id":551},
{"city_id":556,"city_id_district":1000556,"city_name":"安庆","prov_id":551},
{"city_id":557,"city_id_district":1000557,"city_name":"宿州","prov_id":551},
{"city_id":558,"city_id_district":1000558,"city_name":"阜阳","prov_id":551},
{"city_id":559,"city_id_district":1000559,"city_name":"黄山","prov_id":551},
{"city_id":561,"city_id_district":1000561,"city_name":"淮北","prov_id":551},
{"city_id":562,"city_id_district":1000562,"city_name":"铜陵","prov_id":551},
{"city_id":563,"city_id_district":1000563,"city_name":"宣城","prov_id":551},
{"city_id":564,"city_id_district":1000564,"city_name":"六安","prov_id":551},
{"city_id":566,"city_id_district":1000566,"city_name":"池州","prov_id":551},
{"city_id":567,"city_id_district":1000567,"city_name":"亳州","prov_id":551},
{"city_id":571,"city_id_district":1000571,"city_name":"杭州","prov_id":571},
{"city_id":570,"city_id_district":1000570,"city_name":"衢州","prov_id":571},
{"city_id":572,"city_id_district":1000572,"city_name":"湖州","prov_id":571},
{"city_id":573,"city_id_district":1000573,"city_name":"嘉兴","prov_id":571},
{"city_id":574,"city_id_district":1000574,"city_name":"宁波","prov_id":571},
{"city_id":575,"city_id_district":1000575,"city_name":"绍兴","prov_id":571},
{"city_id":576,"city_id_district":1000576,"city_name":"台州","prov_id":571},
{"city_id":577,"city_id_district":1000577,"city_name":"温州","prov_id":571},
{"city_id":578,"city_id_district":1000578,"city_name":"丽水","prov_id":571},
{"city_id":579,"city_id_district":1000579,"city_name":"金华","prov_id":571},
{"city_id":580,"city_id_district":1000580,"city_name":"舟山","prov_id":571},
{"city_id":591,"city_id_district":1000591,"city_name":"福州","prov_id":591},
{"city_id":592,"city_id_district":1000592,"city_name":"厦门","prov_id":591},
{"city_id":593,"city_id_district":1000593,"city_name":"宁德","prov_id":591},
{"city_id":594,"city_id_district":1000594,"city_name":"莆田","prov_id":591},
{"city_id":595,"city_id_district":1000595,"city_name":"泉州","prov_id":591},
{"city_id":596,"city_id_district":1000596,"city_name":"漳州","prov_id":591},
{"city_id":597,"city_id_district":1000597,"city_name":"龙岩","prov_id":591},
{"city_id":598,"city_id_district":1000598,"city_name":"三明","prov_id":591},
{"city_id":599,"city_id_district":1000599,"city_name":"南平","prov_id":591},
{"city_id":731,"city_id_district":1000731,"city_name":"长沙","prov_id":731},
{"city_id":730,"city_id_district":1000730,"city_name":"岳阳","prov_id":731},
{"city_id":732,"city_id_district":1000732,"city_name":"湘潭","prov_id":731},
{"city_id":733,"city_id_district":1000733,"city_name":"株洲","prov_id":731},
{"city_id":734,"city_id_district":1000734,"city_name":"衡阳","prov_id":731},
{"city_id":735,"city_id_district":1000735,"city_name":"郴州","prov_id":731},
{"city_id":736,"city_id_district":1000736,"city_name":"常德","prov_id":731},
{"city_id":737,"city_id_district":1000737,"city_name":"益阳","prov_id":731},
{"city_id":738,"city_id_district":1000738,"city_name":"娄底","prov_id":731},
{"city_id":739,"city_id_district":1000739,"city_name":"邵阳","prov_id":731},
{"city_id":743,"city_id_district":1000743,"city_name":"湘西土家族苗族自治州","prov_id":731},
{"city_id":744,"city_id_district":1000744,"city_name":"张家界","prov_id":731},
{"city_id":745,"city_id_district":1000745,"city_name":"怀化","prov_id":731},
{"city_id":746,"city_id_district":1000746,"city_name":"永州","prov_id":731},
{"city_id":771,"city_id_district":1000771,"city_name":"南宁","prov_id":771},
{"city_id":770,"city_id_district":1000770,"city_name":"防城港","prov_id":771},
{"city_id":772,"city_id_district":1000772,"city_name":"柳州","prov_id":771},
{"city_id":773,"city_id_district":1000773,"city_name":"桂林","prov_id":771},
{"city_id":774,"city_id_district":1000774,"city_name":"梧州","prov_id":771},
{"city_id":775,"city_id_district":1000775,"city_name":"玉林","prov_id":771},
{"city_id":776,"city_id_district":1000776,"city_name":"百色","prov_id":771},
{"city_id":777,"city_id_district":1000777,"city_name":"钦州","prov_id":771},
{"city_id":778,"city_id_district":1000778,"city_name":"河池","prov_id":771},
{"city_id":779,"city_id_district":1000779,"city_name":"北海","prov_id":771},
{"city_id":780,"city_id_district":1000780,"city_name":"崇左","prov_id":771},
{"city_id":781,"city_id_district":1000781,"city_name":"来宾","prov_id":771},
{"city_id":782,"city_id_district":1000782,"city_name":"贵港","prov_id":771},
{"city_id":783,"city_id_district":1000783,"city_name":"贺州","prov_id":771},
{"city_id":791,"city_id_district":1000791,"city_name":"南昌","prov_id":791},
{"city_id":701,"city_id_district":1000701,"city_name":"鹰潭","prov_id":791},
{"city_id":790,"city_id_district":1000790,"city_name":"新余","prov_id":791},
{"city_id":792,"city_id_district":1000792,"city_name":"九江","prov_id":791},
{"city_id":793,"city_id_district":1000793,"city_name":"上饶","prov_id":791},
{"city_id":794,"city_id_district":1000794,"city_name":"抚州","prov_id":791},
{"city_id":795,"city_id_district":1000795,"city_name":"宜春","prov_id":791},
{"city_id":796,"city_id_district":1000796,"city_name":"吉安","prov_id":791},
{"city_id":797,"city_id_district":1000797,"city_name":"赣州","prov_id":791},
{"city_id":798,"city_id_district":1000798,"city_name":"景德镇","prov_id":791},
{"city_id":799,"city_id_district":1000799,"city_name":"萍乡","prov_id":791},
{"city_id":851,"city_id_district":1000851,"city_name":"贵阳","prov_id":851},
{"city_id":852,"city_id_district":1000852,"city_name":"遵义","prov_id":851},
{"city_id":853,"city_id_district":1000853,"city_name":"安顺","prov_id":851},
{"city_id":856,"city_id_district":1000856,"city_name":"铜仁","prov_id":851},
{"city_id":857,"city_id_district":1000857,"city_name":"毕节","prov_id":851},
{"city_id":858,"city_id_district":1000858,"city_name":"六盘水","prov_id":851},
{"city_id":859,"city_id_district":1000859,"city_name":"黔西南","prov_id":851},
{"city_id":855,"city_id_district":1000855,"city_name":"黔东南","prov_id":851},
{"city_id":854,"city_id_district":1000854,"city_name":"黔南州","prov_id":851},
{"city_id":871,"city_id_district":1000871,"city_name":"昆明","prov_id":871},
{"city_id":691,"city_id_district":1000691,"city_name":"西双版纳","prov_id":871},
{"city_id":692,"city_id_district":1000692,"city_name":"德宏","prov_id":871},
{"city_id":870,"city_id_district":1000870,"city_name":"昭通","prov_id":871},
{"city_id":872,"city_id_district":1000872,"city_name":"大理","prov_id":871},
{"city_id":873,"city_id_district":1000873,"city_name":"红河州","prov_id":871},
{"city_id":874,"city_id_district":1000874,"city_name":"曲靖","prov_id":871},
{"city_id":875,"city_id_district":1000875,"city_name":"保山","prov_id":871},
{"city_id":876,"city_id_district":1000876,"city_name":"文山","prov_id":871},
{"city_id":877,"city_id_district":1000877,"city_name":"玉溪","prov_id":871},
{"city_id":878,"city_id_district":1000878,"city_name":"楚雄","prov_id":871},
{"city_id":879,"city_id_district":1000879,"city_name":"普洱","prov_id":871},
{"city_id":883,"city_id_district":1000883,"city_name":"临沧","prov_id":871},
{"city_id":886,"city_id_district":1000886,"city_name":"怒江","prov_id":871},
{"city_id":887,"city_id_district":1000887,"city_name":"迪庆","prov_id":871},
{"city_id":888,"city_id_district":1000888,"city_name":"丽江","prov_id":871},
{"city_id":891,"city_id_district":1000891,"city_name":"拉萨","prov_id":891},
{"city_id":892,"city_id_district":1000892,"city_name":"日喀则","prov_id":891},
{"city_id":893,"city_id_district":1000893,"city_name":"山南","prov_id":891},
{"city_id":894,"city_id_district":1000894,"city_name":"林芝","prov_id":891},
{"city_id":895,"city_id_district":1000895,"city_name":"昌都","prov_id":891},
{"city_id":896,"city_id_district":1000896,"city_name":"那曲","prov_id":891},
{"city_id":897,"city_id_district":1000897,"city_name":"阿里","prov_id":891},
{"city_id":898,"city_id_district":1000898,"city_name":"海口","prov_id":898},
{"city_id":721,"city_id_district":1000721,"city_name":"三亚","prov_id":898},
{"city_id":889,"city_id_district":1000889,"city_name":"屯昌县","prov_id":898},
{"city_id":890,"city_id_district":1000890,"city_name":"儋州市","prov_id":898},
{"city_id":899,"city_id_district":1000899,"city_name":"五指山市","prov_id":898},
{"city_id":900,"city_id_district":1000900,"city_name":"文昌市","prov_id":898},
{"city_id":904,"city_id_district":1000904,"city_name":"澄迈县","prov_id":898},
{"city_id":905,"city_id_district":1000905,"city_name":"琼海市","prov_id":898},
{"city_id":907,"city_id_district":1000907,"city_name":"定安县","prov_id":898},
{"city_id":980,"city_id_district":1000980,"city_name":"临高县","prov_id":898},
{"city_id":981,"city_id_district":1000981,"city_name":"白沙县","prov_id":898},
{"city_id":982,"city_id_district":1000982,"city_name":"昌江县","prov_id":898},
{"city_id":983,"city_id_district":1000983,"city_name":"乐东县","prov_id":898},
{"city_id":984,"city_id_district":1000984,"city_name":"陵水县","prov_id":898},
{"city_id":985,"city_id_district":1000985,"city_name":"保亭县","prov_id":898},
{"city_id":986,"city_id_district":1000986,"city_name":"琼中县","prov_id":898},
{"city_id":988,"city_id_district":1000988,"city_name":"万宁市","prov_id":898},
{"city_id":989,"city_id_district":1000989,"city_name":"东方市","prov_id":898},
{"city_id":931,"city_id_district":1000931,"city_name":"兰州","prov_id":931},
{"city_id":930,"city_id_district":1000930,"city_name":"临夏","prov_id":931},
{"city_id":932,"city_id_district":1000932,"city_name":"定西","prov_id":931},
{"city_id":933,"city_id_district":1000933,"city_name":"平凉","prov_id":931},
{"city_id":934,"city_id_district":1000934,"city_name":"庆阳","prov_id":931},
{"city_id":935,"city_id_district":1000935,"city_name":"武威","prov_id":931},
{"city_id":936,"city_id_district":1000936,"city_name":"张掖","prov_id":931},
{"city_id":937,"city_id_district":1000937,"city_name":"酒泉","prov_id":931},
{"city_id":938,"city_id_district":1000938,"city_name":"天水","prov_id":931},
{"city_id":939,"city_id_district":1000939,"city_name":"陇南","prov_id":931},
{"city_id":941,"city_id_district":1000941,"city_name":"甘南","prov_id":931},
{"city_id":943,"city_id_district":1000943,"city_name":"白银","prov_id":931},
{"city_id":945,"city_id_district":1000945,"city_name":"金昌","prov_id":931},
{"city_id":947,"city_id_district":1000947,"city_name":"嘉峪关","prov_id":931},
{"city_id":951,"city_id_district":1000951,"city_name":"银川","prov_id":951},
{"city_id":952,"city_id_district":1000952,"city_name":"石嘴山","prov_id":951},
{"city_id":953,"city_id_district":1000953,"city_name":"吴忠","prov_id":951},
{"city_id":954,"city_id_district":1000954,"city_name":"固原","prov_id":951},
{"city_id":955,"city_id_district":1000955,"city_name":"中卫","prov_id":951},
{"city_id":971,"city_id_district":1000971,"city_name":"西宁","prov_id":971},
{"city_id":970,"city_id_district":1000970,"city_name":"海北藏族自治州","prov_id":971},
{"city_id":972,"city_id_district":1000972,"city_name":"海东","prov_id":971},
{"city_id":973,"city_id_district":1000973,"city_name":"黄南藏族自治州","prov_id":971},
{"city_id":974,"city_id_district":1000974,"city_name":"海南藏族自治州","prov_id":971},
{"city_id":975,"city_id_district":1000975,"city_name":"果洛藏族自治州","prov_id":971},
{"city_id":976,"city_id_district":1000976,"city_name":"玉树藏族自治州","prov_id":971},
{"city_id":977,"city_id_district":1000977,"city_name":"海西蒙古自治州","prov_id":971},
{"city_id":979,"city_id_district":1000979,"city_name":"格尔木市","prov_id":971},
{"city_id":991,"city_id_district":1000991,"city_name":"乌鲁木齐","prov_id":991},
{"city_id":901,"city_id_district":1000901,"city_name":"塔城","prov_id":991},
{"city_id":902,"city_id_district":1000902,"city_name":"哈密","prov_id":991},
{"city_id":903,"city_id_district":1000903,"city_name":"和田","prov_id":991},
{"city_id":906,"city_id_district":1000906,"city_name":"阿勒泰","prov_id":991},
{"city_id":908,"city_id_district":1000908,"city_name":"克孜勒苏柯尔克孜自治州","prov_id":991},
{"city_id":909,"city_id_district":1000909,"city_name":"博尔塔拉蒙古自治州","prov_id":991},
{"city_id":990,"city_id_district":1000990,"city_name":"克拉玛依","prov_id":991},
{"city_id":992,"city_id_district":1000992,"city_name":"奎屯","prov_id":991},
{"city_id":993,"city_id_district":1000993,"city_name":"石河子","prov_id":991},
{"city_id":994,"city_id_district":1000994,"city_name":"昌吉回族自治州","prov_id":991},
{"city_id":995,"city_id_district":1000995,"city_name":"吐鲁番","prov_id":991},
{"city_id":996,"city_id_district":1000996,"city_name":"巴音郭楞蒙古自治州","prov_id":991},
{"city_id":997,"city_id_district":1000997,"city_name":"阿克苏","prov_id":991},
{"city_id":998,"city_id_district":1000998,"city_name":"喀什","prov_id":991},
{"city_id":999,"city_id_district":1000999,"city_name":"伊犁哈萨克自治州","prov_id":991},
{"city_id":1100,"city_id_district":1001100,"city_name":"省直辖行政单位","prov_id":991}
];

var province = null; // 省代码

var userName;
var authUserId;
var ifsdMessage;

//缓存存储搜索历史
var head_storage;
if(!!window.localStorage){
  head_storage = window.localStorage;
  var headsearchkeypdarr = JSON.parse(head_storage.getItem("headsearchkey"));
  if(!headsearchkeypdarr || headsearchkeypdarr.length<0){
    var headsearchkeyarr = [];
    storageObj(headsearchkeyarr);
  }
}

//由于无法储存数组，转成JSON格式存储
function storageObj(obj) {
  if(!!head_storage){
    var checkedIdStr = JSON.stringify(obj);
    head_storage.setItem("headsearchkey", checkedIdStr);
  }
};

function ghead_getProvince(sim) {
  var rv = null;
  for(var i=0;i<provincesJson.length;i++){
    if(provincesJson[i].code == sim || provincesJson[i].abbr == sim){
      rv = provincesJson[i];
      break;
    }
  }
  return rv;
}

function ghead_getCity(sim) {
  var rv = null;
  for(var i=0;i<citiesJson.length;i++){
    if(citiesJson[i].city_id == sim || citiesJson[i].city_id_district == sim){
      rv = citiesJson[i];
      break;
    }
  }
  return rv;
}

function renderPageHead(){
  var thisURL = document.URL;
	var thisPathname = location.pathname;
    
  var pobj = null; // 省数据
  var cobj = null; // 地市数据
  var prov_id = 0; // 省ID 3位数字
  var city_id = 0; // 地市ID 3-4位数字

	var indexOne = 0;
	var indexTwo = 0;
	var filename = null;
	
  //通过文件后缀获取归属地
  indexOne = thisPathname.lastIndexOf("/");
  indexTwo = thisPathname.lastIndexOf(".");
  if (indexOne < indexTwo) {
    filename = thisPathname.substring(indexOne+1,indexTwo);
    var arrfilename = filename.split("_");
    if (3 <= arrfilename.length) {
      pobj = ghead_getProvince(arrfilename[1]);
      cobj = ghead_getCity(arrfilename[2]);
      if (pobj != null && cobj != null) {
        province = pobj.abbr;
        prov_id = cobj.prov_id;
        city_id = cobj.city_id;
      }
      var days = 90;
      var exp = new Date();
      exp.setTime(exp.getTime() + days * 24 * 60 * 60 * 1000);
      document.cookie = "CmLocation=" + prov_id + "|" + city_id + ";path=/;domain=10086.cn;expires=" + exp.toGMTString();
      document.cookie = "CmProvid=" + province + ";path=/;domain=10086.cn;expires=" + exp.toGMTString();
    }
  }
  
  //通过cookie获取归属地
  if(province == null || prov_id == 0 || city_id == 0) {
    var strCookie = document.cookie;
    var arrCookie = strCookie.split("; ");
    for (var i = 0; i < arrCookie.length; i++) {
      var arr = arrCookie[i].split("=");
      if (2 <= arr.length && "CmLocation" == arr[0]) {
        var strpc = arr[1];
        var arrstrpc = strpc.split("|");
        if (2 <= arrstrpc.length) {
          pobj = ghead_getProvince(arrstrpc[0]);
          cobj = ghead_getCity(arrstrpc[1]);
          if (pobj != null && cobj != null) {
            province = pobj.abbr;
            prov_id = cobj.prov_id;
            city_id = cobj.city_id;
          }
        }
        break;
      }
    }
  }

  //通过ajax ,根据IP定位归属地
  if (province == null || prov_id == 0 || city_id == 0) { 
    var ajaxurlCity = location.protocol + "//www.10086.cn/web-Center/commonservice/ipLocation.do";
    $.ajax({
      type : "POST",
      async : false,
      url: ajaxurlCity, 
      dataType: "json",
      success:function (jsonobj) {
        pobj = ghead_getProvince(jsonobj.province_id);
        cobj = ghead_getCity(jsonobj.city_id);
        if (pobj != null && cobj != null) {
          province = pobj.abbr;
          prov_id = cobj.prov_id;
          city_id = cobj.city_id;
          var days = 90;
          var exp = new Date();
          exp.setTime(exp.getTime() + days*24*60*60*1000); 
          document.cookie = "CmLocation=" + prov_id + "|" + city_id + ";path=/;domain=10086.cn;expires=" + exp.toGMTString();
          document.cookie = "CmProvid=" + province + ";path=/;domain=10086.cn;expires=" + exp.toGMTString();
        }
      },
      error:
        function(XMLHttpRequest, textStatus, errorThrown){
          province = null;
          prov_id = 0;
          city_id = 0;
        }
    });
  }

  //如果是分省链接如/bj/情况生成归属地
  var idxabbr = 0;
  var isProvUrl = false;
  var oldAbbr = "";    
  // 判断是否是分省url
  for(var i=0;i<provincesJson.length;i++){
    idxabbr = thisURL.indexOf("/" + provincesJson[i].abbr + "/");
    if(idxabbr != -1){
      isProvUrl = true;
      oldAbbr = provincesJson[i].abbr;
      break;
    }
  }
  // 处理分省url
  var pobjabbr = !!pobj ? pobj.abbr : null; 
  if(isProvUrl){ 
    if((province == null || prov_id == 0 || city_id == 0) || (oldAbbr != pobjabbr)) {
      //当不存在归属省市，或归属省市与url中的省份代码不一致时，将cookie更新成url省份的省会。
      pobj = ghead_getProvince(oldAbbr);
      for(var i=0;i<citiesJson.length;i++){
        if(citiesJson[i].prov_id == pobj.code){
          cobj = citiesJson[i];
          province = pobj.abbr;
          prov_id = cobj.prov_id;
          city_id = cobj.city_id;
          break;	
        }
      }
      var days = 90;
      var exp = new Date();
      exp.setTime(exp.getTime() + days*24*60*60*1000); 
      document.cookie = "CmLocation=" + prov_id + "|" + city_id + ";path=/;domain=10086.cn;expires=" + exp.toGMTString();
      document.cookie = "CmProvid=" + province + ";path=/;domain=10086.cn;expires=" + exp.toGMTString();
    }
  }
  
  if((province == null || prov_id == 0 || city_id == 0) && (document.domain.indexOf("10086.cn")<0)) {
    if ("undefined" == typeof previewProv) {
      province = "bj";
      prov_id = 100;
      city_id = 100;
      pobj = ghead_getProvince(prov_id);
      cobj = ghead_getCity(city_id);
    }else {
      province = previewProv;
      pobj = ghead_getProvince(province);
      prov_id = pobj.code;
      cobj = ghead_getCity(prov_id);
      city_id = cobj.city_id;
    }
    var days = 90;
    var exp = new Date();
    exp.setTime(exp.getTime() + days*24*60*60*1000); 
    document.cookie = "CmLocation=" + prov_id + "|" + city_id + ";path=/;domain=10086.cn;expires=" + exp.toGMTString();
    document.cookie = "CmProvid=" + province + ";path=/;domain=10086.cn;expires=" + exp.toGMTString();
  }
  //找不到归属地默认北京  
  if(province == null || prov_id == 0 || city_id == 0) {
    province = "bj";
    prov_id = 100;
    city_id = 100;
    pobj = ghead_getProvince(prov_id);
    cobj = ghead_getCity(city_id);
    var days = 90;
    var exp = new Date();
    exp.setTime(exp.getTime() + days * 24 * 60 * 60 * 1000);
    document.cookie = "CmLocation=" + prov_id + "|" + city_id + ";path=/;domain=10086.cn;expires=" + exp.toGMTString();
    document.cookie = "CmProvid=" + province + ";path=/;domain=10086.cn;expires=" + exp.toGMTString();
  }
  
  if(province == null || prov_id == 0 || city_id == 0) {
    var redirecting_url = "/index_5074.htm";
    window.location.href = redirecting_url;
  }
  else{
    var this_ua = navigator.userAgent.toLowerCase();
    if(0 <= this_ua.indexOf("leadeon") || 0 <= this_ua.indexOf("anhuiapp")){
      //绿点APP
    }
    else{
      (function(doc, win) {
        var docEl = doc.documentElement,
                isIOS = navigator.userAgent.match(/\(i[^;]+;( U;)? CPU.+Mac OS X/),
                dpr = isIOS ? Math.min(win.devicePixelRatio, 3) : 1,
                dpr = window.top === window.self ? dpr : 1, //被iframe引用时，禁止缩放
                dpr = 1,
                scale = 1 / dpr,
                resizeEvt = 'orientationchange' in window ? 'orientationchange' : 'resize';
        docEl.dataset.dpr = dpr;
        var metaEl = doc.createElement('meta');
        metaEl.name = 'viewport';
        metaEl.content = 'initial-scale=' + scale + ',maximum-scale=' + scale + ', minimum-scale=' + scale;
        docEl.firstElementChild.appendChild(metaEl);
        var recalc = function() {
          var width = docEl.clientWidth;
          if (width / dpr > 750) {
            width = 750 * dpr;
          }
          // 乘以100，px : rem = 100 : 1
          docEl.style.fontSize = 100 * (width / 750) + 'px';
        };
        recalc()
        if (!doc.addEventListener) return;
        win.addEventListener(resizeEvt, recalc, false);
      })(document, window);
      initHeadHtml(cobj);
      initMHeadAlertHtml(pobj,cobj);
      writeHtml(cobj);
      updateLogin(pobj,cobj);
    }
  }
}

//判断域名是否是集团网站(不是省公司网站即算作集团网站)
function isJTSite(domain) {
  var rv = true;
  if(domain != null && 0 < domain.length)  {
    domain = domain.toLowerCase();
    for (var i=0;i<provincesJson.length;i++) {
      if(domain.indexOf(provincesJson[i].abbr + ".10086.cn") != -1){
        rv = false;
        break;
      }
    }
  }
  return rv;
}

/*处理二级地市工单链接*/
function secondCitylink(url,city_id){ 
   if(url.indexOf("http://")!=0 && url.indexOf(",")>=0 && url.indexOf("-")>=0){
      var cityUrl = url.split(";");
	  if(!!cityUrl){  
	     for(var i=0;i<cityUrl.length;i++){
		    var cityUd = cityUrl[i].split(",");  
			if(!!cityUd[1]){
			   var cityUl = cityUd[1].split("-"); 
			   if(!!cityUl){
			      if(cityUl[0] == (city_id+"")){
				     return cityUl[1];
				  }
			   }
			}
		 }
	  }
   }
   else{
     return url;
   }
}

//冒泡处理
function mpDoHead(){
  var e=arguments.callee.caller.arguments[0]||event; 
    if (e && e.stopPropagation) {
    e.stopPropagation();
    } else if (window.event) {
    window.event.cancelBubble = true;
  }
}

function initHeadHtml(c){
  var headSearchHtml = '';
  headSearchHtml += '<input type="text" class="search_input" id="head_searchval" placeholder="请输入关键字" autocomplete="off" title="关键字必须至少有一个汉字或英文字母" maxlength="20">';
  headSearchHtml += '<div class="magnifier" id="head_searchbutton"></div>';
  headSearchHtml += '<div class="magnifier_tips hide" id="head_searchhistory">';
  headSearchHtml += '</div>';
  headSearchHtml += '<div class="magnifier_tips hide" id="head_searchlenovo">';
  headSearchHtml += '</div>';
  var headCityHtml = '';
  headCityHtml += '<li><span>全部省份</span></li>';
  headCityHtml += '<li><dl class="clearfix"><dt><span>A-G</span></dt><dd><a href="javascript:void(0);" prov_id="100" prov_abbr="bj" prov_name="北京">北京</a><a href="javascript:void(0);" prov_id="551" prov_abbr="ah" prov_name="安徽">安徽</a><a href="javascript:void(0);" prov_id="230" prov_abbr="cq" prov_name="重庆">重庆</a><a href="javascript:void(0);" prov_id="591" prov_abbr="fj" prov_name="福建">福建</a><a href="javascript:void(0);" prov_id="200" prov_abbr="gd" prov_name="广东">广东</a><a href="javascript:void(0);" prov_id="771" prov_abbr="gx" prov_name="广西">广西</a><a href="javascript:void(0);" prov_id="931" prov_abbr="gs" prov_name="甘肃">甘肃</a><a href="javascript:void(0);" prov_id="851" prov_abbr="gz" prov_name="贵州">贵州</a></dd></dl></li>';
  headCityHtml += '<li><dl class="clearfix"><dt><span>H-J</span></dt><dd><a href="javascript:void(0);" prov_id="311" prov_abbr="he" prov_name="河北">河北</a><a href="javascript:void(0);" prov_id="371" prov_abbr="ha" prov_name="河南">河南</a><a href="javascript:void(0);" prov_id="898" prov_abbr="hi" prov_name="海南">海南</a><a href="javascript:void(0);" prov_id="270" prov_abbr="hb" prov_name="湖北">湖北</a><a href="javascript:void(0);" prov_id="731" prov_abbr="hn" prov_name="湖南">湖南</a><a href="javascript:void(0);" prov_id="451" prov_abbr="hl" prov_name="黑龙江">黑龙江</a><a href="javascript:void(0);" prov_id="431" prov_abbr="jl" prov_name="吉林">吉林</a><a href="javascript:void(0);" prov_id="250" prov_abbr="js" prov_name="江苏">江苏</a><a href="javascript:void(0);" prov_id="791" prov_abbr="jx" prov_name="江西">江西</a></dd></dl></li>';
  headCityHtml += '<li><dl class="clearfix"><dt><span>L-S</span></dt><dd><a href="javascript:void(0);" prov_id="240" prov_abbr="ln" prov_name="辽宁">辽宁</a><a href="javascript:void(0);" prov_id="471" prov_abbr="nm" prov_name="内蒙古">内蒙古</a><a href="javascript:void(0);" prov_id="951" prov_abbr="nx" prov_name="宁夏">宁夏</a><a href="javascript:void(0);" prov_id="971" prov_abbr="qh" prov_name="青海">青海</a><a href="javascript:void(0);" prov_id="210" prov_abbr="sh" prov_name="上海">上海</a><a href="javascript:void(0);" prov_id="280" prov_abbr="sc" prov_name="四川">四川</a><a href="javascript:void(0);" prov_id="531" prov_abbr="sd" prov_name="山东">山东</a><a href="javascript:void(0);" prov_id="351" prov_abbr="sx" prov_name="山西">山西</a><a href="javascript:void(0);" prov_id="290" prov_abbr="sn" prov_name="陕西">陕西</a></dd></dl></li>';
  headCityHtml += '<li><dl class="clearfix"><dt><span>T-Z</span></dt><dd><a href="javascript:void(0);" prov_id="220" prov_abbr="tj" prov_name="天津">天津</a><a href="javascript:void(0);" prov_id="991" prov_abbr="xj" prov_name="新疆">新疆</a><a href="javascript:void(0);" prov_id="891" prov_abbr="xz" prov_name="西藏">西藏</a><a href="javascript:void(0);" prov_id="871" prov_abbr="yn" prov_name="云南">云南</a><a href="javascript:void(0);" prov_id="571" prov_abbr="zj" prov_name="浙江">浙江</a></dd></dl></li>';
  
  //head_hot推荐词按照新规则读取接口来做
  var headFrameHtml = '';
  headFrameHtml += '<div class="common_head">';
  headFrameHtml += '<div class="common_head_con">';
  headFrameHtml += '<div class="common_head_con_top_right" id="head_topright">';
  headFrameHtml += '<div id="head_topright_nav" style="float:left;"></div>';
  headFrameHtml += '<div id="head_topright_login" style="float:left;"></div>';
  headFrameHtml += '</div>';
  headFrameHtml += '<div class="common_head_con_bottom_box" id="head_botbox">';
  headFrameHtml += '<div class="logo"></div>';
  headFrameHtml += '<div class="bottom_box_nav"></div>';
  headFrameHtml += '<div class="bottom_box_right">';
  headFrameHtml += '<div class="search_box">';
  headFrameHtml += '<div class="search" id="head_search">'+headSearchHtml+'</div>';
  headFrameHtml += '<div class="hot" id="head_hot"></div>';
  headFrameHtml += '</div>';
  headFrameHtml += '<div class="login" style="display:none;" id="head_login"></div>';
  headFrameHtml += '<div class="dropdown" id="head_place">';
  headFrameHtml += '<div class="city" title="'+c.city_name+'">'+c.city_name+'</div>';
  headFrameHtml += '<ul class="head-dropdown-menu hide" id="DivCity">';
  headFrameHtml += headCityHtml;
  headFrameHtml += '</ul>';
  headFrameHtml += '<ul class="head-dropdown-menu" id="divdishi" style="display:none;">';
  headFrameHtml += '<li><span></span><a href="javascript:void(0);"><span class="blue">[返回全部省份]</span></a></li>';
  headFrameHtml += '<li><dl class="clearfix dishi"><dd></dd></dl></li>';
  headFrameHtml += '</ul>';
  headFrameHtml += '</div>';
  headFrameHtml += '</div>';
  headFrameHtml += '</div>';
  headFrameHtml += '</div>';
  headFrameHtml += '</div>';
  $('#head').append(headFrameHtml);
  
  var headMCommonHtml = '';
  headMCommonHtml += '<div class="common_head_m" id="headm_common">';
  headMCommonHtml += '<div class="logo"></div>';
  headMCommonHtml += '<div class="dropdown_m" id="headm_city"><div class="city">'+c.city_name+'</div></div>';
  headMCommonHtml += '<div class="dropdown_list_m" id="headm_menu"></div>';
  headMCommonHtml += '</div>';
  var headAsHtml = '';
  headAsHtml += '<div class="about_us_head" id="headm_aboutus">';
  headAsHtml += '<div class="about_us_head_con"></div>';
  headAsHtml += '</div>';
  $('#head').append(headMCommonHtml+headAsHtml);
  
  getHeadHotSearchKeys(c);
  
  //选择地市
  $('#head_place .city').click(function(){
    mpDoHead();
    $("#divdishi").hide();
    $('#DivCity').removeClass('hide'); 
    $('#head_searchhistory').addClass('hide');
    $('#head_searchlenovo').addClass('hide');
  });
  $(document).click(function(){
    $('#DivCity').addClass('hide');
    $('#head_searchhistory').addClass('hide');
    $('#head_searchlenovo').addClass('hide');
    $("#divdishi").css("display","none");
  });
  //搜索输入关键词
  //联想词交互
  $('#head_search').bind('input propertychange', function(){  
    var searchkeyword = $.trim($('#head_searchval').val());    
    if(!!searchkeyword && searchkeyword!=$('#head_searchval')[0].defaultValue){
      $('#head_searchhistory').addClass('hide');
      getHeadLxSearchKeys(searchkeyword,c);
    }
    else{
      $('#head_searchlenovo').addClass('hide');
      getHistorySearchKeys(c);
    }
  });
  $('#head_searchlenovo').on('click','ul li',function(){
    mpDoHead();
    $('#head_searchval').val($(this).text());
    $('#head_searchlenovo').addClass('hide');
  });
  //展示历史搜索
  $('#head_searchval').click(function(){
    mpDoHead();
    $('#DivCity').addClass('hide');
    getHistorySearchKeys(c);
    return false;
  })
  //搜索
  $('#head_searchbutton').click(function(){
    checkValHead($("#head_searchval"));
    var searchkeyword = $.trim($('#head_searchval').val()); 
    if(typeof(_tag)!= "undefined"){_tag.dcsMultiTrack("WT.event","ABOUTUS_TOP_C_SS_SEARCH_"+searchkeyword+"_"+c.prov_id+"|"+c.city_id);};
    //上限10组，如果超出替换掉最开始词语
    if(!!searchkeyword && !!head_storage){ 
      var headsearchkeygetarr = JSON.parse(head_storage.getItem("headsearchkey"));
      if(!!headsearchkeygetarr){
        if($.inArray(searchkeyword,headsearchkeygetarr)<0){
          if(headsearchkeygetarr.length<10){
            headsearchkeygetarr.push(searchkeyword);
          }
          else{
            headsearchkeygetarr.shift();
            headsearchkeygetarr.push(searchkeyword);
          }
        }
        else{
          headsearchkeygetarr.push(headsearchkeygetarr.splice(headsearchkeygetarr.indexOf(searchkeyword), 1)[0]);
        }
        storageObj(headsearchkeygetarr);
      }
      //搜索按新规则处理
      var searchurl = '';
      if($('#head_searchval')[0].defaultValue == searchkeyword){
        searchurl = !!$(this).attr('defaultlink') ? $(this).attr('defaultlink') : 'https://search.10086.cn/isearch/firstPortal/#/news?key='+encodeURIComponent(searchkeyword)+'&areacode='+c.prov_id+'&citycode='+c.city_id+'&WT.ac=search_portal&area='+province;
      }
      else{
        searchurl = 'https://search.10086.cn/isearch/firstPortal/#/news?key='+encodeURIComponent(searchkeyword)+'&areacode='+c.prov_id+'&citycode='+c.city_id+'&WT.ac=search_portal&area='+province;
      }
      if(!!searchurl){
        window.open(searchurl);
      }
    }
  });
  $("#head_searchval").keypress(function (e) {
    if(e.keyCode == 13) {
      var searchkeyword = $.trim($('#head_searchval').val()); 
      if(typeof(_tag)!= "undefined"){_tag.dcsMultiTrack("WT.event","ABOUTUS_TOP_C_SS_SEARCH_"+searchkeyword+"_"+c.prov_id+"|"+c.city_id);};
      //上限10组，如果超出替换掉最开始词语
      if(!!searchkeyword && !!head_storage){ 
        var headsearchkeygetarr = JSON.parse(head_storage.getItem("headsearchkey"));
        if(!!headsearchkeygetarr){
          if($.inArray(searchkeyword,headsearchkeygetarr)<0){
            if(headsearchkeygetarr.length<10){
              headsearchkeygetarr.push(searchkeyword);
            }
            else{
              headsearchkeygetarr.shift();
              headsearchkeygetarr.push(searchkeyword);
            }
          }
          else{
            headsearchkeygetarr.push(headsearchkeygetarr.splice(headsearchkeygetarr.indexOf(searchkeyword), 1)[0]);
          }
          storageObj(headsearchkeygetarr);
        }
        //搜索按新规则处理
        var searchurl = '';
        if($('#head_searchval')[0].defaultValue == searchkeyword){
          searchurl = !!$('#head_searchbutton').attr('defaultlink') ? $('#head_searchbutton').attr('defaultlink') : 'https://search.10086.cn/isearch/firstPortal/#/news?key='+encodeURIComponent(searchkeyword)+'&areacode='+c.prov_id+'&citycode='+c.city_id+'&WT.ac=search_portal&area='+province;
        }
        else{
          searchurl = 'https://search.10086.cn/isearch/firstPortal/#/news?key='+encodeURIComponent(searchkeyword)+'&areacode='+c.prov_id+'&citycode='+c.city_id+'&WT.ac=search_portal&area='+province;
        }
        if(!!searchurl){
          window.open(searchurl);
        }
      }
    }
  });
  //删除搜索历史,用mousedown替换调click防止focus冲突
  $('#head_searchhistory').delegate('li.history .delete','mousedown',function(){
    if(!!head_storage){
      var delheadstroagearr = [];
      storageObj(delheadstroagearr);
      $('#head_searchhistory').html('').addClass('hide');
    }
  });
  $('#head_searchhistory').delegate('li:not(.history) .delete','mousedown',function(){
    var head_thissearchkey = $(this).attr('searchkey');
    if(!!head_thissearchkey && !!head_storage){
      var headsearchkeygetarr = JSON.parse(head_storage.getItem("headsearchkey"));
      if(!!headsearchkeygetarr){
        if($.inArray(head_thissearchkey,headsearchkeygetarr)>=0){
          headsearchkeygetarr.splice($.inArray(head_thissearchkey,headsearchkeygetarr),1);
          storageObj(headsearchkeygetarr);
        }
      }
    }
    $(this).parent('li').remove();
    if(!$('#head_searchhistory ul li:not(.history)') || $('#head_searchhistory ul li:not(.history)').length<=0){   
      $('#head_searchhistory').html('').addClass('hide');
    }
  });
  //地市选择
  $('#DivCity dd a').click(function(){
    mpDoHead();
    var head_prov_id = $(this).attr("prov_id"); 
    var head_prov_abbr = $(this).attr("prov_abbr");
    var head_prov_name = $(this).attr("prov_name"); 
    if(typeof(_tag)!= 'undefined'){_tag.dcsMultiTrack('WT.event','ABOUTUS_TOP_C_UP_SWITCH_' +head_prov_id+"_"+head_prov_id);}
    if (head_prov_id == 100 || head_prov_id == 210 || head_prov_id == 220 || head_prov_id == 230) { //4个直辖市
      $('#DivCity').addClass('hide');
      headjump("http://www.10086.cn/" + head_prov_abbr + "/",head_prov_abbr,head_prov_id,head_prov_id);
    }else{
      headdrawingCity(head_prov_id,head_prov_abbr,head_prov_name); // 绘制地市信息
    }
  });
  $("#divdishi dl.dishi dd").delegate("a","click",function(){
    var head_prov_href = $(this).attr("prov_href");
		var head_prov_abbr = $(this).attr("prov_abbr");
		var head_prov_id = $(this).attr("prov_id");
		var head_city_id = $(this).attr("city_id");
    headjump(head_prov_href,head_prov_abbr,head_prov_id,head_city_id);
  });
  $('#divdishi a:eq(0)').click(function(){
    mpDoHead();
    $("#DivCity").removeClass('hide');
    $("#divdishi").css("display","none");
  });
}
//获取搜索关键词
function getHeadHotSearchKeys(c){
  var curtime = (new Date).getTime(); // 当前时间
	var url = "/web-Center/commonservice/getHotWord.do";
	var secret = getSecret();
	var version = getVersion();
	var timestamp = curtime;
	var digest = getDigest(curtime,secret);
	var conversationId = getConversationId(curtime);
	
	var json  = {};
	json["serviceName"] = "getHotWord";
	
	var header = {};
	header["version"] = version;
	header["timestamp"] = timestamp;
	header["digest"] = digest;
	header["conversationId"] = conversationId;
	//如果是IE8,IE9,往header中写入参数ie89和key4IE89
	if (typeof(ie89) != "undefined") {
		header["ie89"] = ie89;
		header["key4IE89"] = key4IE89;
	}
	json["header"] = header;
	
	var data = {};
	data["channelId"] = getChannelId();
  data["provId"] = c.prov_id;
	json["data"] = data;
	
	$.ajax({
		type : "POST",
		url : url,
		data : {requestJson : JSON.stringify(json)},
		async : true,
		xhrFields:{
		  withCredentials:true
		},
		crossDomain:true,
		success : function(rs) {
			var result = JSON.parse(rs); 
			if (!!result && !!result.responseCode && result.responseCode == "0000"){
				var defWordList = result.data.defWordList; //默认词
				var hotWordList = result.data.hotWordList; //热词
        if(!!defWordList && defWordList.length>0){
          var defWordName = !!defWordList[0].defWord ? defWordList[0].defWord : '';
          var defWordLink = !!defWordList[0].url ? defWordList[0].url : 'https://search.10086.cn/isearch/firstPortal/#/news?key='+encodeURIComponent(defWordName)+'&areacode='+c.prov_id+'&citycode='+c.city_id+'&WT.ac=search_portal&area='+province;
          if(!!defWordName){
            $('#head_searchval')[0].defaultValue = defWordName;
            $('#head_searchval').val(defWordName).attr('onfocus','javascript:if(this.value=="'+defWordName+'"){this.value="";}').attr('onblur','javascript:if(this.value==""){this.value="'+defWordName+'";};');
            $('#head_searchbutton').attr('defaultLink',defWordLink).attr('proid',c.prov_id).attr('cityid',c.city_id);
          }
        }
        if(!!hotWordList && hotWordList.length>0){
          var hotWordHtml = '';
          for(var i=0;i<hotWordList.length;i++){
            var hotWordName = !!hotWordList[i].hotWord ? hotWordList[i].hotWord : '';
            var hotWordLink = !!hotWordList[i].url ? hotWordList[i].url : 'https://search.10086.cn/isearch/firstPortal/#/news?key='+encodeURIComponent(hotWordName)+'&areacode='+c.prov_id+'&citycode='+c.city_id+'&WT.ac=search_portal&area='+province;
            hotWordHtml += !!hotWordName ? '<a href="'+hotWordLink+'" target="_blank" onclick="javascript:if(typeof(_tag)!= \'undefined\'){_tag.dcsMultiTrack(\'WT.event\',\'ABOUTUS_TOP_C_SS_RCSS_'+(i+1)+'_'+hotWordName+'_'+c.prov_id + '|' + c.city_id +'\');}">'+hotWordName+'</a>' : '';
          }
          $('#head_hot').html(hotWordHtml);
        }
			}
		}
	});
}
//获取历史搜索词
function getHistorySearchKeys(c){
  var searchkeyword = $.trim($('#head_searchval').val()); 
  if(!searchkeyword || searchkeyword==$('#head_searchval')[0].defaultValue){ 
    if(!!head_storage){
      var headsearchkeygetarr = JSON.parse(head_storage.getItem("headsearchkey"));
      if(!!headsearchkeygetarr && headsearchkeygetarr.length>0){
        var historyLiHtml = '';
        historyLiHtml += '<ul>';
        historyLiHtml += '<li class="history">历史搜索<span class="delete"></span></li>';
        for(var i=headsearchkeygetarr.length-1;i>=0;i--){
          var seachHistoryLink = headsearchkeygetarr[i] == $('#head_searchval')[0].defaultValue ? (!!$('#head_searchbutton').attr('defaultlink') ? $('#head_searchbutton').attr('defaultlink') : 'https://search.10086.cn/isearch/firstPortal/#/news?key='+encodeURIComponent(headsearchkeygetarr[i])+'&areacode='+c.prov_id+'&citycode='+c.city_id+'&WT.ac=search_portal&area='+province) : 'https://search.10086.cn/isearch/firstPortal/#/news?key='+encodeURIComponent(headsearchkeygetarr[i])+'&areacode='+c.prov_id+'&citycode='+c.city_id+'&WT.ac=search_portal&area='+province;
          historyLiHtml += '<li><a href="'+seachHistoryLink+'">'+headsearchkeygetarr[i]+'</a><span class="delete" searchkey="'+headsearchkeygetarr[i]+'"></span></li>';
        }
        historyLiHtml += '</ul>';
        $('#head_searchhistory').html(historyLiHtml);
        $('#head_searchhistory').removeClass('hide');
      }
    }
  }
  else{
    $('#head_searchhistory').addClass('hide');
  }
}

//获取搜索联想词
function getHeadLxSearchKeys(hdtips,cobj){
  var ifsucgetkeys = false;
  var curtime = (new Date).getTime(); // 当前时间
  var url = "/web-Center/commonservice/getTipsWord.do";
  var secret = getSecret();
  var version = getVersion();
  var timestamp = curtime;
  var digest = getDigest(curtime,secret);
  var conversationId = getConversationId(curtime);
  
  var json  = {};
  json["serviceName"] = "getTipsWord";
  
  var header = {};
  header["version"] = version;
  header["timestamp"] = timestamp;
  header["digest"] = digest;
  header["conversationId"] = conversationId;
  //如果是IE8,IE9,往header中写入参数ie89和key4IE89
  if (typeof(ie89) != "undefined") {
    header["ie89"] = ie89;
    header["key4IE89"] = key4IE89;
  }
  json["header"] = header;
  
  var data = {};
  data["channelId"] = getChannelId();
  data["tip"] = hdtips;
  json["data"] = data;
  
  $.ajax({
    type : "POST",
    url : url,
    data : {requestJson : JSON.stringify(json)},
    async : true,
    xhrFields:{
      withCredentials:true
    },
    crossDomain:true,
    success : function(rs) {
      var result = JSON.parse(rs); 
      if (!!result && !!result.responseCode && result.responseCode == "0000"){
        ifsucgetkeys = true;
        var tipsWordList = result.data.tipsWordList; //联想词
        headLxData = tipsWordList;
        dealLenovoList(tipsWordList);
      }
    },
    complete:function(){
      if(!ifsucgetkeys){
        $('#head_searchlenovo').html('').addClass('hide');
      }
    }
  });
}
//处理联想词列表
function dealLenovoList(lenovodata){
  if(!!lenovodata && lenovodata.length>0){
    var tipsWordLength = lenovodata.length > 10 ? 10 : lenovodata.length;
    var lenovoWordsHtml = '';
    lenovoWordsHtml += '<ul>';
    for(var i=0;i<tipsWordLength;i++){
      var tipsWordName = !!lenovodata[i].tipsWord ? lenovodata[i].tipsWord : '';
      lenovoWordsHtml += !!tipsWordName ? '<li><a href="javascript:;">'+tipsWordName+'</a></li>' : '';
    }
    lenovoWordsHtml += '</ul>';
    $('#head_searchlenovo').html(lenovoWordsHtml).removeClass('hide');
  }
  else{
    $('#head_searchlenovo').html('').addClass('hide');
  }
}
// 绘制地市弹出层
function headdrawingCity(prov_id,prov_abbr,prov_name){
	$('#DivCity').addClass('hide');
	$("#divdishi").css("display","block");   
	$("#divdishi span:eq(0)").html(prov_name);
	$("#divdishi dl.dishi dd").empty();
  var headSecondCityHtml = '';
  for(var i=0;i<citiesJson.length;i++){
    if(prov_id == citiesJson[i].prov_id){
      headSecondCityHtml += '<a href="javascript:void(0);" class="ac_show_city" prov_href="http://www.10086.cn/'+prov_abbr+'/" prov_abbr="'+prov_abbr+'" prov_id="'+citiesJson[i].prov_id+'" city_id="'+citiesJson[i].city_id+'" onclick="javascript:if(typeof(_tag)!= \'undefined\'){_tag.dcsMultiTrack(\'WT.event\',\'ABOUTUS_TOP_C_UP_SWITCH_'+citiesJson[i].prov_id+'_'+citiesJson[i].city_id+'\');}">'+citiesJson[i].city_name+'</a>';
    }
  }
  $("#divdishi dl.dishi dd").html(headSecondCityHtml);
}
//地市跳转
function headjump(prov_href,prov_abbr,prov_id,city_id) {
	var days = 90;
	var exp = new Date();
	var thisURL = document.URL;
	var goUrl = "";
	var isProvUrl = false;
	var idxabbr = 0; // url中的省简称位置

	exp.setTime(exp.getTime() + days * 24 * 60 * 60 * 1000);
	document.cookie = "CmLocation=" + prov_id + "|" + city_id + ";path=/;domain=10086.cn;expires=" + exp.toGMTString();
	document.cookie = "CmProvid=" + prov_abbr + ";path=/;domain=10086.cn;expires=" + exp.toGMTString();

	var hostname = window.location.host;
	if (hostname.indexOf("10086.cn") != -1) {
		// 判断是否是分省url
		for (var i = 0; i < provincesJson.length; i++) {
			idxabbr = thisURL.indexOf("/" + provincesJson[i].abbr + "/");
			if (idxabbr != -1) {
				isProvUrl = true;
				break;
			}
		}
		if (isProvUrl) {
			goUrl = thisURL.substring(0, idxabbr + 1); 
		}
		else {
			goUrl = thisURL;
			var indeOne = goUrl.indexOf("#");
			if (0 <= indeOne) {
				goUrl = goUrl.substring(0, indeOne);
			}
			if(goUrl.indexOf('headrndnum=')>=0){
				var headrndnumWz = goUrl.indexOf('headrndnum=');
				goUrl = goUrl.substring(0, headrndnumWz-1);
			}
			indeOne = goUrl.indexOf("?");
			if (0 <= indeOne) {
				goUrl += "&headrndnum=" + Math.random();
			}
			else {
				goUrl += "?headrndnum=" + Math.random();
			}
		}
	}
	else {
		goUrl = prov_href;
	}
	if (typeof(_tag) != 'undefined') {_tag.dcsMultiTrack('WT.event', 'ABOUTUS_TOP_'+hdFlag+'_UP_SWITCH_' + prov_id + "|" + city_id);};
	window.location.href = goUrl;
}

function initMHeadAlertHtml(p,c){
  var mheadPros = '';
  for(var i=0;i<provincesJson.length;i++){
    if(p.code == citiesJson[i].code){
      mheadPros += '<li><a href="javascript:;" pcode="'+provincesJson[i].code+'" class="cur">'+provincesJson[i].name+'</a></li>';
    }
    else{
      mheadPros += '<li><a href="javascript:;" pcode="'+provincesJson[i].code+'">'+provincesJson[i].name+'</a></li>';
    }
  }
  var mheadFrameHtml = '';
  mheadFrameHtml += '<div class="dropdown_m_menu" style="display:none;" id="head_mmenu">';
  mheadFrameHtml += '<h3>省市选择<div class="close"></div></h3>';
  mheadFrameHtml += '<div class="dingwei">点击获取定位城市<div class="dingwei_icon"></div></div>';
  mheadFrameHtml += '<div class="city_m_con" id="head_mplace">';
  mheadFrameHtml += '<div class="left">';
  mheadFrameHtml += '<ul>'+mheadPros+'</ul>';
  mheadFrameHtml += '</div>';
  mheadFrameHtml += '<div class="right"><ul></ul></div>';
  mheadFrameHtml += '</div>';
  mheadFrameHtml += '</div>';
  mheadFrameHtml += '<div class="dropdown_list_m_menu" style="display:none;" id="head_mnav">';
  mheadFrameHtml += '<h3>选择主页<div class="close"></div></h3>';
  mheadFrameHtml += '<div class="dropdown_list_m_con">';
  mheadFrameHtml += '<ul><li><a href="/" onclick="javascript:if(typeof(_tag)!= \'undefined\'){_tag.dcsMultiTrack(\'WT.event\',\'ABOUTUS_TOP_M_NAV_SY_'+c.prov_id + '|' + c.city_id +'\');}">首页</a></li><li><a href="/aboutus/" onclick="javascript:if(typeof(_tag)!= \'undefined\'){_tag.dcsMultiTrack(\'WT.event\',\'ABOUTUS_TOP_M_NAV_ABOUTUS_'+c.prov_id + '|' + c.city_id +'\');}">关于移动首页</a></li></ul>';
  mheadFrameHtml += '</div>';
  mheadFrameHtml += '</div>';
  mheadFrameHtml += '<div class="layer" style="display:none;" id="head_mlayer"></div>';
  $('#head').append(mheadFrameHtml);
  
  headShowCitys(100);
  
  //打开地市选择
  $('#headm_city').click(function(){
    $("#head_mmenu").slideDown();
    $("#head_mlayer").show();
  });
  //关闭地市选择
  $('#head_mmenu .close').click(function(){
    $("#head_mmenu").slideUp();
    $("#head_mlayer").hide();
  });
  //选择地市
  $('#head_mplace .left ul li a').click(function(){
    $('#head_mplace .left ul li').removeClass('cur');
    $(this).parent('li').addClass('cur');
    headShowCitys($(this).attr('pcode'));
    $('#head_mplace .right').scrollTop(0);
  });
  $('#head_mplace .right ul').delegate('li a','click',function(){
    $('#head_mplace .right ul li').removeClass('cur');
    $(this).parent('li').addClass('cur');
    var head_prov_abbr = ghead_getProvince($(this).attr("prov_id"));
		var head_prov_id = $(this).attr("prov_id");
		var head_city_id = $(this).attr("city_id");
    var gothishref = 'http://www.10086.cn/aboutus/'+head_prov_abbr+'/';
    headjump(gothishref,head_prov_abbr,head_prov_id,head_city_id);
  });
  //弹出菜单
  $('#headm_menu').click(function(){
    $("#head_mnav").slideDown();
    $("#head_mlayer").show();
  });
  $('#head_mnav .close,#head_mlayer').click(function(){
    $("#head_mnav").slideUp();
    $("#head_mlayer").hide();
  });
  //点击定位
  $('#head').delegate('#head_mmenu .dingwei','click',function(){
    getMHeadPosition();
  });
}

function headShowCitys(m_proid){
  var headMCitysHtml = '';
  for(var i=0;i<citiesJson.length;i++){
    if(citiesJson[i].prov_id == m_proid){
      headMCitysHtml += '<li><a href="javascript:;" prov_id="'+m_proid+'" city_id="'+citiesJson[i].city_id+'">'+citiesJson[i].city_name+'</a></li>';
    }
  }
  $('#head_mplace .right ul').html(headMCitysHtml);
}

function writeHtml(c){
  //获取页头JSON
  $.getJSON('/aboutus/head/'+province+'/5046233_11697_21753.json', function(data){
		if(!!data && !!data.cData && !!data.cData.content){  
			var headContent = data.cData.content;
      var wza_cmname = ''; 
      //顶部导航区域
      if(!!headContent.topNav && headContent.topNav.length>0){
        var headTopHtml = '';
        var topNavContent = headContent.topNav; 
        for(var i=0;i<topNavContent.length;i++){
          var topNavCon = topNavContent[i];
          var topNavCon_title = !!topNavCon.title ? $.trim(topNavCon.title) : '';
          var topNavCon_actionUrl = !!topNavCon.actionUrl ? topNavCon.actionUrl : 'javascript:;';
          var topNavCon_cm = '';
          switch(topNavCon_title){
            case '个人中心' : topNavCon_cm = 'ABOUTUS_TOP_'+hdFlag+'_UP_SELF_'+c.prov_id + '|' + c.city_id; break;
            case '证照信息' : topNavCon_cm = 'ABOUTUS_TOP_'+hdFlag+'_UP_ZZXX_'+c.prov_id + '|' + c.city_id; break;
            case 'English' : topNavCon_cm = 'ABOUTUS_TOP_'+hdFlag+'_UP_ENGLISH_'+c.prov_id + '|' + c.city_id;; break;
            case 'ENGLISH' : topNavCon_cm = 'ABOUTUS_TOP_'+hdFlag+'_UP_ENGLISH_'+c.prov_id + '|' + c.city_id;; break;
            default:break;
          }
          if(!!topNavCon_title && topNavCon_title != '网站无障碍'){
            if(!!topNavCon.sso_mobile_auth_actionUrl && topNavCon.sso_mobile_auth_actionUrl.length>0 && topNavCon.sso_mobile_auth_actionUrl[0] == '0' && topNavCon.sso_sourceid_actionUrl && !!topNavCon.sso_param_actionUrl){
              headTopHtml += '<span><a href="javascript:;" ssohref="'+topNavCon.actionUrl+'" sourceid="'+topNavCon.sso_sourceid_actionUrl+'" tokenname="'+topNavCon.sso_param_actionUrl+'" onclick="javascript:if(typeof(_tag)!= \'undefined\'){_tag.dcsMultiTrack(\'WT.event\',\''+topNavCon_cm+'\');}">'+topNavCon_title+'</a></span>';
            }
            else{
              headTopHtml += '<span><a href="'+topNavCon_actionUrl+'" onclick="javascript:if(typeof(_tag)!= \'undefined\'){_tag.dcsMultiTrack(\'WT.event\',\''+topNavCon_cm+'\');}">'+topNavCon_title+'</a></span>';
            }
          }
          else if(!!topNavCon_title && topNavCon_title == '网站无障碍'){
            //只显示无障碍
            if(!judgeMTHead){
              var head_pathname = location.pathname.toUpperCase();
              var head_pathname_arr = head_pathname.split('/');
              if(!!head_pathname_arr && head_pathname_arr.length>0){
                for(var j=0;j<head_pathname_arr.length;j++){
                  if(!!head_pathname_arr[j] && head_pathname_arr[j].length>0){
                    wza_cmname = head_pathname_arr[j];
                    break;
                  }
                }
              }
              headTopHtml += '<span><a href="javascript:void(0)" id="cniil_wza" class="rose">网站无障碍</a></span>';
            }
          }
        }
        $('#head_topright_nav').append(headTopHtml);
      }
      //无障碍
      if(!judgeMTHead && !!$("#cniil_wza") && $("#cniil_wza").length>0){
        $("#cniil_wza").click(function(){
          if(typeof(_tag)!='undefined'){
            _tag.dcsMultiTrack('WT.event','ABOUTUS_TOP_C_UP_WZWZA_ABOUTUS_'+c.prov_id + '|' + c.city_id +'');
          }
        })
      }
      //logo区域
      if(!!headContent.logo && headContent.logo.length>0){
        var topNavLogo = headContent.logo;
        $('#head_botbox .logo').append('<a href="http://www.10086.cn/" onclick="javascript:if(typeof(_tag)!= \'undefined\'){_tag.dcsMultiTrack(\'WT.event\',\'ABOUTUS_TOP_C_UP_LOGO_'+c.prov_id + '|' + c.city_id +'\');}"><img src="'+topNavLogo+'" alt="中国移动欢迎您"/></a>');
        $('#headm_common .logo').append('<a href="http://www.10086.cn/" onclick="javascript:if(typeof(_tag)!= \'undefined\'){_tag.dcsMultiTrack(\'WT.event\',\'ABOUTUS_TOP_M_UP_LOGO_'+c.prov_id + '|' + c.city_id +'\');}"><img src="'+topNavLogo+'" alt="中国移动欢迎您"/></a>');
        /*头部IPV6展示*/
        $.ajax({
          type : "POST",
          url : "/web-Center/commonservice/getUserIp.do",
          async : true,
          success: function(result) { 
            var rv = JSON.parse(result);
            if (!!rv && rv.responseCode == '0000'){
              if (rv.type == 2) {
                $('#head_botbox .logo').append('<img src="/images/aboutus/ipv6.png" class="ipv6">');
                $('#headm_common .logo').append('<img src="/images/aboutus/ipv6.png" class="ipv6">');
              }
            }
          },error:function(){}
        });
      }
      //一级导航二级导航区域
      if(!!headContent.firstNav && headContent.firstNav.length>0){
        var firstNavHtml = '';
        var secondNavHtml = '';
        var mheadNavHtml = '';
        var firstNavContent = headContent.firstNav;
        for(var i=0;i<firstNavContent.length;i++){
          var firstNavCon = firstNavContent[i];
          var firstNavCon_title = !!firstNavCon.title ? firstNavCon.title : '';
          var firstNavCon_actionUrl = !!firstNavCon.actionUrl ? firstNavCon.actionUrl : 'javascript:;';
          var firstNavCon_cm = '';
          switch(firstNavCon_title){
            case '首页' : firstNavCon_cm = 'ABOUTUS_TOP_'+hdFlag+'_DH_SY_'+c.prov_id + '|' + c.city_id; break;
            case '网上营业厅' : firstNavCon_cm = 'ABOUTUS_TOP_'+hdFlag+'_DH_SHOP_'+c.prov_id + '|' + c.city_id; break;
            case '我的移动' : firstNavCon_cm = 'ABOUTUS_TOP_'+hdFlag+'_DH_MY_'+c.prov_id + '|' + c.city_id; break;
            case '服务中心' : firstNavCon_cm = 'ABOUTUS_TOP_'+hdFlag+'_DH_SUPPORT_'+c.prov_id + '|' + c.city_id;; break;
            case '关于中国移动' : firstNavCon_cm = 'ABOUTUS_TOP_'+hdFlag+'_DH_ABOUT_'+c.prov_id + '|' + c.city_id;; break;
            default:break;
          }
          if(!!firstNavCon.sso_mobile_auth_actionUrl && firstNavCon.sso_mobile_auth_actionUrl.length>0 && firstNavCon.sso_mobile_auth_actionUrl[0] == '0' && firstNavCon.sso_sourceid_actionUrl && !!firstNavCon.sso_param_actionUrl){
            if(firstNavCon_title == '关于中国移动'){
              firstNavHtml += '<span><a href="javascript:;" ssohref="'+firstNavCon.actionUrl+'" sourceid="'+firstNavCon.sso_sourceid_actionUrl+'" tokenname="'+firstNavCon.sso_param_actionUrl+'" class="cur" onclick="javascript:if(typeof(_tag)!= \'undefined\'){_tag.dcsMultiTrack(\'WT.event\',\''+firstNavCon_cm+'\');}">'+firstNavCon_title+'</a></span>';
            }
            else{
              firstNavHtml += '<span><a href="javascript:;" ssohref="'+firstNavCon.actionUrl+'" sourceid="'+firstNavCon.sso_sourceid_actionUrl+'" tokenname="'+firstNavCon.sso_param_actionUrl+'" onclick="javascript:if(typeof(_tag)!= \'undefined\'){_tag.dcsMultiTrack(\'WT.event\',\''+firstNavCon_cm+'\');}">'+firstNavCon_title+'</a></span>';
            }
          }
          else{
            if(firstNavCon_title == '关于中国移动'){
              firstNavHtml += '<span><a href="'+firstNavCon_actionUrl+'" class="cur" onclick="javascript:if(typeof(_tag)!= \'undefined\'){_tag.dcsMultiTrack(\'WT.event\',\''+firstNavCon_cm+'\');}">'+firstNavCon_title+'</a></span>';
            }
            else{
              firstNavHtml += '<span><a href="'+firstNavCon_actionUrl+'" onclick="javascript:if(typeof(_tag)!= \'undefined\'){_tag.dcsMultiTrack(\'WT.event\',\''+firstNavCon_cm+'\');}">'+firstNavCon_title+'</a></span>';
            }
          }
          if(firstNavCon_title == '关于中国移动' && !!firstNavCon.secNav && firstNavCon.secNav.length>0){
            var secNavContent = firstNavCon.secNav;
            for(var j=0;j<secNavContent.length;j++){
              var secNavCon = secNavContent[j];
              var secNavCon_title = !!secNavCon.title ? secNavCon.title : '';
              var secNavCon_actionUrl = !!secNavCon.actionUrl ? secNavCon.actionUrl : 'javascript:;';
              var secNavCon_cm = '';
              switch(secNavCon_title){
                case '新闻中心' : secNavCon_cm = 'ABOUTUS_TOP_'+hdFlag+'_NAV_NEWS_'+c.prov_id + '|' + c.city_id; break;
                case '信息公开' : secNavCon_cm = 'ABOUTUS_TOP_'+hdFlag+'_NAV_XXGK_'+c.prov_id + '|' + c.city_id; break;
                case '业务合作' : secNavCon_cm = 'ABOUTUS_TOP_'+hdFlag+'_NAV_HEZUO_'+c.prov_id + '|' + c.city_id; break;
                case '社会责任' : secNavCon_cm = 'ABOUTUS_TOP_'+hdFlag+'_NAV_CSR_'+c.prov_id + '|' + c.city_id;; break;
                case '企业文化' : secNavCon_cm = 'ABOUTUS_TOP_'+hdFlag+'_NAV_CULTURE_'+c.prov_id + '|' + c.city_id;; break;
                case '党团建设' : secNavCon_cm = 'ABOUTUS_TOP_'+hdFlag+'_NAV_DANGTUAN_'+c.prov_id + '|' + c.city_id;; break;
                default:break;
              }
              if(!!secNavCon.sso_mobile_auth_actionUrl && secNavCon.sso_mobile_auth_actionUrl.length>0 && secNavCon.sso_mobile_auth_actionUrl[0] == '0' && secNavCon.sso_sourceid_actionUrl && !!secNavCon.sso_param_actionUrl){
                secondNavHtml += '<span><a href="javascript:;" ssohref="'+secNavCon.actionUrl+'" sourceid="'+secNavCon.sso_sourceid_actionUrl+'" tokenname="'+secNavCon.sso_param_actionUrl+'" target="_blank" onclick="javascript:if(typeof(_tag)!= \'undefined\'){_tag.dcsMultiTrack(\'WT.event\',\''+secNavCon_cm+'\');}">'+secNavCon_title+'</a></span>';
                mheadNavHtml += '<li><a href="javascript:;" ssohref="'+secNavCon.actionUrl+'" sourceid="'+secNavCon.sso_sourceid_actionUrl+'" tokenname="'+secNavCon.sso_param_actionUrl+'" onclick="javascript:if(typeof(_tag)!= \'undefined\'){_tag.dcsMultiTrack(\'WT.event\',\''+secNavCon_cm+'\');}">'+secNavCon_title+'</a></li>';
              }
              else{
                secondNavHtml += '<span><a href="'+secNavCon_actionUrl+'" target="_blank" onclick="javascript:if(typeof(_tag)!= \'undefined\'){_tag.dcsMultiTrack(\'WT.event\',\''+secNavCon_cm+'\');}">'+secNavCon_title+'</a></span>';
                mheadNavHtml += '<li><a href="'+secNavCon_actionUrl+'" onclick="javascript:if(typeof(_tag)!= \'undefined\'){_tag.dcsMultiTrack(\'WT.event\',\''+secNavCon_cm+'\');}">'+secNavCon_title+'</a></li>';
              }
            }
          }
        }
        $('#head_botbox .bottom_box_nav').append(firstNavHtml);
        $('#headm_aboutus .about_us_head_con').append(secondNavHtml);
        $('#head_mnav ul').append(mheadNavHtml);
      }
    }
    //高亮导航，缺少党团建设目录
    var headThisUrl = location.pathname;
    var headThisLight = 0;
    if (headThisUrl.indexOf("/aboutus/news/") >= 0) {
      //新闻中心
      headThisLight = 0;
    }
    else if (headThisUrl.indexOf("/aboutus/xxgk/") >= 0) {
      //信息公开
      headThisLight = 1;
    }
    else if (headThisUrl.indexOf("/aboutus/hezuo/") >= 0) {
      //业务合作
      headThisLight = 2;
    }
    else if (headThisUrl.indexOf("/aboutus/csr/") >= 0) {
      //企业责任
      headThisLight = 3;
    }
    else if (headThisUrl.indexOf("/aboutus/culture/") >= 0) {
      //企业文化
      headThisLight = 4;
    }
    $('#headm_aboutus .about_us_head_con span:eq('+headThisLight+')').addClass('on');
  })
}

//登录信息
function updateLogin(pobj,cobj){
	//读取cookie信息
	var strCookie = document.cookie;
	var arrCookie = strCookie.split("; ");
	var is_login = null;
	var CmLocation = null;
	var prov_id = null;
	var city_id = null;
	for (var i=0;i<arrCookie.length;i++){
		var arr = arrCookie[i].split("=");
		if ("is_login" == arr[0]) {
			is_login = arr[1];
			break;
		}
		if("CmLocation" == arr[0]){
			CmLocation = arr[1];
			var arr2 = CmLocation.split("|");
			prov_id = arr2[0];
			city_id = arr2[1];
		}
	}
	   	
  var ifsucheadlogin = false;
  var channelId = getAuthChannelId();
  var backUrl = window.location.href;
  
  //校验用户是否已登录
  var isLogin = getCookie("is_login");
  if(isLogin == true || isLogin == "true"){ 
    var hasLogin = false;
    var curtime = (new Date).getTime(); // 当前时间
    var url = this_protocol+"www1.10086.cn/web-Center/authCenter/checkUserLogin.do";
    var secret = getSecret();
    var version = getVersion();
    var timestamp = curtime;
    var digest = getDigest(curtime,secret);
    var conversationId = getConversationId(curtime);
    
    var json  = {};
    json["serviceName"] = "";
    
    var header = {};
    header["version"] = version;
    header["timestamp"] = timestamp;
    header["digest"] = digest;
    header["conversationId"] = conversationId;
    //如果是IE8,IE9,往header中写入参数ie89和key4IE89
    if (typeof(ie89) != "undefined"){
      header["ie89"] = ie89;
      header["key4IE89"] = key4IE89;
    }
    json["header"] = header;
    
    var data = {};
    data["channelId"] = channelId;
    json["data"] = data;
    
    $.ajax({
      type : "POST",
      url : url,
      //data直接传入json格式字符串
      data : JSON.stringify(json),
      //contentType指定为text/plain
      contentType : 'text/plain',
      async : true,
      xhrFields:{
        withCredentials:true
      },
      crossDomain:true,
      success : function(rs) { 
        if (!!rs) { 
          var result = JSON.parse(rs); 
          var responseCode = !!result.result && result.result.response_code ? result.result.response_code : ''; 
          if (responseCode == '0000') { 
            ifsucheadlogin = true;
            var f = result.result.data.isLogin; 
            if (!!f) {
              hasLogin = true;
              userName = result.result.data.user;
              authUserId = result.result.data.authUserId;
              ifsdMessage = parseInt(result.result.data.validStatus);
              var ifphoneuser = result.result.data.userType == '01' ? true : false;
              
              //用户已登录
              if(!!hasLogin && !!userName){
                //根据是否接入统一认证分省处理登录情况
                var headLoginAreaHtml = '';
                headLoginAreaHtml += '<span class="s2" id="head_139Msg"></span>';
                headLoginAreaHtml += '<span class="s3" id="head_welcome"></span>';
                headLoginAreaHtml += !!ifphoneuser ? '<div class="eyebox" id="head_checkyz"></div>' : '';
                headLoginAreaHtml += '<span class="s4" id="head_logout">退出</span>';
                $('#head_topright_login').append(headLoginAreaHtml);
                  //显示登录状态信息
                  //显示欢迎信息
                  var phoneNumber = "";
                  var phoneNumber_yc = "";
                  if(!!ifphoneuser){
                    var eyestatusgyyd = !!getCookie("eyestatus") ? getCookie("eyestatus") : "";
                    phoneNumber = !!ifsdMessage ? userName : userName.replace(userName.substring(3,7), "****");
                    phoneNumber = !!eyestatusgyyd && eyestatusgyyd == "1" ? phoneNumber.replace(phoneNumber.substring(3,7), "****") : phoneNumber;
                    phoneNumber_yc = userName.replace(userName.substring(3,7), "****");
                  }
                  else{
                    phoneNumber = userName.length > 11 ? userName.substring(0, 10) + '...' : userName;
                  }
                  $('#head_welcome').html('您好，'+phoneNumber);
                  
                  //显示验证
                  if(!!ifphoneuser){
                    var ifeyeopen = phoneNumber.indexOf("****")>=0 ? false : true;
                    var eyestatus = !!ifsdMessage ? "eyeshow" : "eyeclose";
									  var eyeopen = !!ifeyeopen ? "o" : "c";
									  var eyeimgs = !!ifeyeopen ? "Icon_zhengyan.png" : "Icon_biyan.png";
                    var headEyeCheckHtml = '';
                    headEyeCheckHtml += '<a href="javascript:;" id="'+eyestatus+'" oc='+eyeopen+' class="ariaskiptheme"><img class="eye" src="/images/aboutus/'+eyeimgs+'"></a>';
                    if(!ifsdMessage){
                      headEyeCheckHtml += '<div class="alertBox" id="headyzbox" style="display: none;">';
                      headEyeCheckHtml += '<h4><img src="/images/aboutus/eyeSafe.png">身份验证</h4>';
                      headEyeCheckHtml += '<p class="txt" setedaria="true" tabindex="0">为保证您的账号安全，需要对您的手机号<span class="phonenum">'+phoneNumber+'</span>进行验证。</p>';
                      headEyeCheckHtml += '<span class="txt">短信验证码：</span><form class="form clear"><input type="text" id="yz_input" maxlength="6"  onkeyup="this.value=this.value.replace(/[^0-9]/g,\'\')" class="inputxt"/><input type="button" id="yz_get" value="获取验证码" class="btntxt"/></form><span class="txt txtR" id="yz_alert" style="display:none;"></span><div class="buttons clear"><button class="sure">认证</button><button class="cancel">取消</button></div>';
                      headEyeCheckHtml += '</div>';
                    }
                    if(!!$('#head_checkyz') && $('#head_checkyz').length>0){
                      $('#head_checkyz').html(headEyeCheckHtml);
                    }
                  }
                  
                  //显示邮箱邮件数量
                  get139Message(cobj);
                  
                  if(!!ifphoneuser && !!userName && !!phoneNumber_yc){
                   if(!!ifsdMessage){
                    lookPm(userName,phoneNumber_yc);
                   }
                   else{
                    doPm(userName,phoneNumber_yc,cobj);
                   }
                  }
                  
                  //退出
                  $('#head_logout').click(function(){
                    if(typeof(_tag)!= 'undefined'){_tag.dcsMultiTrack('WT.event','ABOUTUS_TOP_C_UP_EXIT_'+cobj.prov_id + '|' + cobj.city_id +'');};
                    headLogout();
                  });
                  
              } else {
                checkToken(true,pobj,cobj,backUrl,channelId);
              }        
              } else {
                checkToken(true,pobj,cobj,backUrl,channelId);
              }
            }
           }
      }, 
      error : function() {
      },
      complete : function(){
        if(!ifsucheadlogin){
          checkToken(false,pobj,cobj,backUrl,channelId);
        }
      }      
    });
  }
  else{
    checkToken(false,pobj,cobj,backUrl,channelId);
  }	  
}

/*设置切换小眼睛cookie*/
function setEyeStatusCookieGyyd(estatus){
  var eyedays = 90;
  var eyeexp = new Date();
  eyeexp.setTime(eyeexp.getTime()+(eyedays*24*60*60*1000));
  document.cookie = "eyestatus=" + estatus + ";path=/;domain=10086.cn;expires=" + eyeexp.toGMTString();
}

/*切换验证PC*/
function lookPm(a,b){ 
	if(!!$("#eyeshow") && $("#eyeshow").length>0){ 
		$("#eyeshow").click(function(){ 
		   if($(this).attr("oc") == "o"){
			  $(this).attr("oc","c").find("img.eye").attr("src","/images/aboutus/Icon_biyan.png");
        $('#head_welcome').text('您好，'+b);
        setEyeStatusCookieGyyd(1);
		   }
		   else if($(this).attr("oc") == "c"){
			  $(this).attr("oc","o").find("img.eye").attr("src","/images/aboutus/Icon_zhengyan.png");
        $('#head_welcome').text('您好，'+a);
        setEyeStatusCookieGyyd(2);
		   }
		});
	}
}

/*进入验证PC*/
function doPm(a,b,cobj){
  var if_showxz = true;
  if(!!$("#eyeclose") && $("#eyeclose").length>0){
    if(!!if_showxz){
     $("#eyeclose").click(function(){
      if($("#headyzbox").css("display") == "none"){
        $("#headyzbox").css("display","block");
        if(typeof(_tag)!= 'undefined'){_tag.dcsMultiTrack('WT.event','ABOUTUS_TOP_C_UP_YZ_GO_'+cobj.prov_id + '|' + cobj.city_id);}
      }
      else if($("#headyzbox").css("display") == "block"){
        $("#headyzbox").css("display","none");
      }
     });
    }	   
	}
	
	$("#headyzbox .buttons button").each(function(){
    $(this).hover(function(){
      $("#headyzbox .buttons button").css("background","#dfddde");
      $(this).css("background","#3eb4fa");
    });
	});
	
	//手机短信验证码发送
	var if_smssuccess = false;
	//获取短信
	//重发倒计时
	var time = 0;
	var countDown;
	var changeTime = function(){
    $("#yz_get").attr("disabled",true).css('cursor','not-allowed');
		time-=1;
		$("#yz_get").addClass("btntxtG").val(time+"s");
		if(time<=0){
		  $("#yz_get").attr("disabled",false).css('cursor','pointer');
			$("#yz_get").removeClass("btntxtG").val("获取验证码");
			if_smssuccess = false;
			clearInterval(countDown);
		}
	}
	//获取短信
	$("#yz_get").click(function(){
	   if(!!a){
			$("#yz_alert").html("").css("display","none");
			if(!$(this).hasClass("btntxtG") && time <= 0){
				time = 60;
				countDown = setInterval(changeTime,1000);
				getYm();
			}
		}
		if(typeof(_tag)!= 'undefined'){_tag.dcsMultiTrack('WT.event','ABOUTUS_TOP_C_UP_YZ_CODE_'+cobj.prov_id + '|' + cobj.city_id);}
	})
	
	//验证短信
	$("#headyzbox .buttons button.sure").click(function(){
	   if(!!if_smssuccess){
        $('#yz_alert').html('').css('display','none');
        var yz_code = $('#yz_input').val();
        if(!!yz_code && $.trim(yz_code).length>0){
           jyYm(yz_code);
        }
        else{
           $('#yz_alert').html("验证码不能为空").css('display','block');
        }
		 }
		 else{
		    $('#yz_alert').html("请先获取短信验证码").css('display','block');
		 }
		 if(typeof(_tag)!= 'undefined'){_tag.dcsMultiTrack('WT.event','ABOUTUS_TOP_C_UP_YZ_RZ_'+cobj.prov_id + '|' + cobj.city_id);}
	});
	
	//取消短信
	$("#headyzbox .buttons button.cancel").click(function(){
		 $('#headyzbox').css('display','none');
		 if(typeof(_tag)!= 'undefined'){_tag.dcsMultiTrack('WT.event','ABOUTUS_TOP_C_UP_YZ_GB_'+cobj.prov_id + '|' + cobj.city_id);}
	});    

	//获取验证码
	function getYm(){
			var curtime = (new Date).getTime(); 
			var url = location.protocol+"//www1.10086.cn/web-Center/commonservice/sendSms.do";
			var secret = getSecret();
			var version = getVersion();
			var timestamp = curtime;
			var digest = getDigest(curtime,secret);
			var conversationId = getConversationId(curtime);
			
			var json  = {};
			json["serviceName"] = "sendSms";
			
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
			data["type"] = 1;
			
			json["data"] = data;
			
			$.ajax({
				type : "POST",
				url : url,
				data : {requestJson : JSON.stringify(json)},
				async : true,
				xhrFields:{withCredentials:true},crossDomain:true,
				success : function(rs) { 
					var result = JSON.parse(rs);
					if (result.result.response_code == "0000") {
						if_smssuccess = true;
					}				
					else{
						$('#yz_alert').html(result.result.response_desc).css('display','block');
						if_smssuccess = false;
					}
				}, 
				error : function(){
				   $('#yz_alert').html("网络访问错误").css('display','block');
				}
			});
	}

	//校验验证码
	function jyYm(s){
			var curtime = (new Date).getTime(); 
			var url = location.protocol+"//www1.10086.cn/web-Center/commonservice/validateSms.do";
			var secret = getSecret();
			var version = getVersion();
			var timestamp = curtime;
			var digest = getDigest(curtime,secret);
			var conversationId = getConversationId(curtime);
			
			var json  = {};
			json["serviceName"] = "validateSms";
			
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
			data["type"] = 1;
			data["smsCode"] = encryptHead(s);
			
			json["data"] = data;
			
			$.ajax({
				type : "POST",
				url : url,
				data : {requestJson : JSON.stringify(json)},
				async : true,
				xhrFields:{withCredentials:true},crossDomain:true,
				success : function(rs) {  
					var result = JSON.parse(rs);
					if (result.result.response_code == "0000") {
						location.reload();
					}				
					else{
						$('#yz_alert').html(result.result.response_desc).css('display','block');
					}
				}, 
				error : function(){
				   $('#yz_alert').html("网络访问错误").css('display','block');
				}
			});
	}
}

//退出登录
function headLogout() {
	var curtime = (new Date).getTime(); 
	var url = this_protocol+"www1.10086.cn/web-Center/authCenter/logout.do";
	var secret = getSecret();
	var version = getVersion();
	var timestamp = curtime;
	var digest = getDigest(curtime,secret);
	var conversationId = getConversationId(curtime);
	var channelId = getAuthChannelId();
	
	var json  = {};
	json["serviceName"] = "if008_user_logout";
	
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
	data["channelId"] = channelId;
	json["data"] = data;
	
	$.ajax({
		type : "POST",
		url : url,
		data : JSON.stringify(json),
		contentType : 'text/plain',
		async : true,
		xhrFields:{
			  withCredentials:true
			},
        crossDomain:true,
		success : function(rs) {
			if (!!rs) {
				var result = JSON.parse(rs);
				var responseCode = result.result.response_code;
					delCookie("is_login");
          delCookie("eyestatus");
					window.location = window.location;
			}
		},
		error : function() {}
	});
}

//获取139邮箱邮件数量
function get139Message(cobj) {
	var ifShowMail = false;
	var curtime = (new Date).getTime(); 
	var url = this_protocol+"www1.10086.cn/web-Center/mailService/unreadMailCount.do";
	var secret = getSecret();
	var version = getVersion();
	var timestamp = curtime;
	var digest = getDigest(curtime,secret);
	var conversationId = getConversationId(curtime);
	var channelId = "0702";
	
	var json  = {};
	json["serviceName"] = "unreadMailCount";
	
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
	data["channelId"] = channelId;
	json["data"] = data;
	
	$.ajax({
		type : "POST",
		url : url,
		data : JSON.stringify(json),
		contentType : 'text/plain',
		async : true,
		xhrFields:{
			  withCredentials:true
			},
		crossDomain:true,
		success : function(rs) {
			var result = JSON.parse(rs);
			var responseCode = result.result.response_code;
			if (responseCode == '0000') {
				var mailCount = result.result.data.unreadCount;
				if(parseInt(mailCount) >= 0){
					ifShowMail = true;
					mailCount = parseInt(mailCount) > 99 ? '99+' : mailCount+'';
					$("#head_139Msg").html("邮件 " + mailCount).css("display","inline-block");
					$("#head_139Msg").click(function(){
					  if(typeof(_tag)!= "undefined"){_tag.dcsMultiTrack("WT.event","ABOUTUS_TOP_C_UP_MAIL_"+cobj.prov_id + "|" + cobj.city_id +"");} 
					  go139Link();
					});
				}
			}
		},
		complete:function(){
			if(!ifShowMail){
				$("#head_139Msg").remove();
			}
		}
	});
}

/*获取139邮箱跳转链接,邮箱单点登陆*/
function go139Link(){
	var ifGoMail = false;
	var curtime = (new Date).getTime(); 
	var url = this_protocol+"www1.10086.cn/web-Center/mailService/ssoLogin.do";
	var secret = getSecret();
	var version = getVersion();
	var timestamp = curtime;
	var digest = getDigest(curtime,secret);
	var conversationId = getConversationId(curtime);
	
	var json  = {};
	json["serviceName"] = "ssoLogin";
	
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
	
	$.ajax({
		type : "POST",
		url : url,
		data : JSON.stringify(json),
		contentType : 'text/plain',
		async : true,
		xhrFields:{
			  withCredentials:true
			},
		crossDomain:true,
		success : function(rs) {
			var result = JSON.parse(rs);
			var responseCode = result.result.response_code; 
			if (responseCode == '0000') {
				var goMailUrl = result.result.data.ssoLoginUrl; 
				if(!!goMailUrl && !!$("#head_139Msg") && $("#head_139Msg").length>0){	
					ifGoMail = true;
					window.open(goMailUrl);
				}
			}
		},
		complete:function(){
			if(!ifGoMail){
				$("#head_139Msg").css('cursor','default');
			}
		}
	});
}


/*获取COOKIE*/
function getCookie(sName){
	var aCookie = document.cookie.split("; ");
	var aCrumb = null;
	for (var i=0; i < aCookie.length; i++) {
		aCrumb = aCookie[i].split("=");
		if (sName == aCrumb[0]) {
			return unescape(aCrumb[1]);
		}
	}
	return null;
}

function delCookie(name){
	var exp = new Date();  
  exp.setTime(exp.getTime() - 1);  
  var cval = getCookie(name);  
  if(cval != null){
     document.cookie= name + "=" + cval + ";path=/;domain=.10086.cn;expires=" + exp.toGMTString();  
  }
}

/*html编码函数*/
function htmlEncode(text) {
  return text.replace(/&/g, '&amp;').replace(/\"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function htmlDecode(text) {
  return text.replace(/&amp;/g, '&').replace(/&quot;/g, '\"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

/*lib融合*/
(function($){

var rotateLeft = function(lValue, iShiftBits) {
return (lValue << iShiftBits) | (lValue >>> (32 - iShiftBits));
}

var addUnsigned = function(lX, lY) {
var lX4, lY4, lX8, lY8, lResult;
lX8 = (lX & 0x80000000);
lY8 = (lY & 0x80000000);
lX4 = (lX & 0x40000000);
lY4 = (lY & 0x40000000);
lResult = (lX & 0x3FFFFFFF) + (lY & 0x3FFFFFFF);
if (lX4 & lY4) return (lResult ^ 0x80000000 ^ lX8 ^ lY8);
if (lX4 | lY4) {
if (lResult & 0x40000000) return (lResult ^ 0xC0000000 ^ lX8 ^ lY8);
else return (lResult ^ 0x40000000 ^ lX8 ^ lY8);
} else {
return (lResult ^ lX8 ^ lY8);
}
}

var F = function(x, y, z) {
return (x & y) | ((~ x) & z);
}

var G = function(x, y, z) {
return (x & z) | (y & (~ z));
}

var H = function(x, y, z) {
return (x ^ y ^ z);
}

var I = function(x, y, z) {
return (y ^ (x | (~ z)));
}

var FF = function(a, b, c, d, x, s, ac) {
a = addUnsigned(a, addUnsigned(addUnsigned(F(b, c, d), x), ac));
return addUnsigned(rotateLeft(a, s), b);
};

var GG = function(a, b, c, d, x, s, ac) {
a = addUnsigned(a, addUnsigned(addUnsigned(G(b, c, d), x), ac));
return addUnsigned(rotateLeft(a, s), b);
};

var HH = function(a, b, c, d, x, s, ac) {
a = addUnsigned(a, addUnsigned(addUnsigned(H(b, c, d), x), ac));
return addUnsigned(rotateLeft(a, s), b);
};

var II = function(a, b, c, d, x, s, ac) {
a = addUnsigned(a, addUnsigned(addUnsigned(I(b, c, d), x), ac));
return addUnsigned(rotateLeft(a, s), b);
};

var convertToWordArray = function(string) {
var lWordCount;
var lMessageLength = string.length;
var lNumberOfWordsTempOne = lMessageLength + 8;
var lNumberOfWordsTempTwo = (lNumberOfWordsTempOne - (lNumberOfWordsTempOne % 64)) / 64;
var lNumberOfWords = (lNumberOfWordsTempTwo + 1) * 16;
var lWordArray = Array(lNumberOfWords - 1);
var lBytePosition = 0;
var lByteCount = 0;
while (lByteCount < lMessageLength) {
lWordCount = (lByteCount - (lByteCount % 4)) / 4;
lBytePosition = (lByteCount % 4) * 8;
lWordArray[lWordCount] = (lWordArray[lWordCount] | (string.charCodeAt(lByteCount) << lBytePosition));
lByteCount++;
}
lWordCount = (lByteCount - (lByteCount % 4)) / 4;
lBytePosition = (lByteCount % 4) * 8;
lWordArray[lWordCount] = lWordArray[lWordCount] | (0x80 << lBytePosition);
lWordArray[lNumberOfWords - 2] = lMessageLength << 3;
lWordArray[lNumberOfWords - 1] = lMessageLength >>> 29;
return lWordArray;
};

var wordToHex = function(lValue) {
var WordToHexValue = "", WordToHexValueTemp = "", lByte, lCount;
for (lCount = 0; lCount <= 3; lCount++) {
lByte = (lValue >>> (lCount * 8)) & 255;
WordToHexValueTemp = "0" + lByte.toString(16);
WordToHexValue = WordToHexValue + WordToHexValueTemp.substr(WordToHexValueTemp.length - 2, 2);
}
return WordToHexValue;
};

var uTF8Encode = function(string) {
string = string.replace(/\x0d\x0a/g, "\x0a");
var output = "";
for (var n = 0; n < string.length; n++) {
var c = string.charCodeAt(n);
if (c < 128) {
output += String.fromCharCode(c);
} else if ((c > 127) && (c < 2048)) {
output += String.fromCharCode((c >> 6) | 192);
output += String.fromCharCode((c & 63) | 128);
} else {
output += String.fromCharCode((c >> 12) | 224);
output += String.fromCharCode(((c >> 6) & 63) | 128);
output += String.fromCharCode((c & 63) | 128);
}
}
return output;
};

$.extend({
md5: function(string) {
var x = Array();
var k, AA, BB, CC, DD, a, b, c, d;
var S11=7, S12=12, S13=17, S14=22;
var S21=5, S22=9 , S23=14, S24=20;
var S31=4, S32=11, S33=16, S34=23;
var S41=6, S42=10, S43=15, S44=21;
string = uTF8Encode(string);
x = convertToWordArray(string);
a = 0x67452301; b = 0xEFCDAB89; c = 0x98BADCFE; d = 0x10325476;
for (k = 0; k < x.length; k += 16) {
AA = a; BB = b; CC = c; DD = d;
a = FF(a, b, c, d, x[k+0], S11, 0xD76AA478);
d = FF(d, a, b, c, x[k+1], S12, 0xE8C7B756);
c = FF(c, d, a, b, x[k+2], S13, 0x242070DB);
b = FF(b, c, d, a, x[k+3], S14, 0xC1BDCEEE);
a = FF(a, b, c, d, x[k+4], S11, 0xF57C0FAF);
d = FF(d, a, b, c, x[k+5], S12, 0x4787C62A);
c = FF(c, d, a, b, x[k+6], S13, 0xA8304613);
b = FF(b, c, d, a, x[k+7], S14, 0xFD469501);
a = FF(a, b, c, d, x[k+8], S11, 0x698098D8);
d = FF(d, a, b, c, x[k+9], S12, 0x8B44F7AF);
c = FF(c, d, a, b, x[k+10], S13, 0xFFFF5BB1);
b = FF(b, c, d, a, x[k+11], S14, 0x895CD7BE);
a = FF(a, b, c, d, x[k+12], S11, 0x6B901122);
d = FF(d, a, b, c, x[k+13], S12, 0xFD987193);
c = FF(c, d, a, b, x[k+14], S13, 0xA679438E);
b = FF(b, c, d, a, x[k+15], S14, 0x49B40821);
a = GG(a, b, c, d, x[k+1], S21, 0xF61E2562);
d = GG(d, a, b, c, x[k+6], S22, 0xC040B340);
c = GG(c, d, a, b, x[k+11], S23, 0x265E5A51);
b = GG(b, c, d, a, x[k+0], S24, 0xE9B6C7AA);
a = GG(a, b, c, d, x[k+5], S21, 0xD62F105D);
d = GG(d, a, b, c, x[k+10], S22, 0x2441453);
c = GG(c, d, a, b, x[k+15], S23, 0xD8A1E681);
b = GG(b, c, d, a, x[k+4], S24, 0xE7D3FBC8);
a = GG(a, b, c, d, x[k+9], S21, 0x21E1CDE6);
d = GG(d, a, b, c, x[k+14], S22, 0xC33707D6);
c = GG(c, d, a, b, x[k+3], S23, 0xF4D50D87);
b = GG(b, c, d, a, x[k+8], S24, 0x455A14ED);
a = GG(a, b, c, d, x[k+13], S21, 0xA9E3E905);
d = GG(d, a, b, c, x[k+2], S22, 0xFCEFA3F8);
c = GG(c, d, a, b, x[k+7], S23, 0x676F02D9);
b = GG(b, c, d, a, x[k+12], S24, 0x8D2A4C8A);
a = HH(a, b, c, d, x[k+5], S31, 0xFFFA3942);
d = HH(d, a, b, c, x[k+8], S32, 0x8771F681);
c = HH(c, d, a, b, x[k+11], S33, 0x6D9D6122);
b = HH(b, c, d, a, x[k+14], S34, 0xFDE5380C);
a = HH(a, b, c, d, x[k+1], S31, 0xA4BEEA44);
d = HH(d, a, b, c, x[k+4], S32, 0x4BDECFA9);
c = HH(c, d, a, b, x[k+7], S33, 0xF6BB4B60);
b = HH(b, c, d, a, x[k+10], S34, 0xBEBFBC70);
a = HH(a, b, c, d, x[k+13], S31, 0x289B7EC6);
d = HH(d, a, b, c, x[k+0], S32, 0xEAA127FA);
c = HH(c, d, a, b, x[k+3], S33, 0xD4EF3085);
b = HH(b, c, d, a, x[k+6], S34, 0x4881D05);
a = HH(a, b, c, d, x[k+9], S31, 0xD9D4D039);
d = HH(d, a, b, c, x[k+12], S32, 0xE6DB99E5);
c = HH(c, d, a, b, x[k+15], S33, 0x1FA27CF8);
b = HH(b, c, d, a, x[k+2], S34, 0xC4AC5665);
a = II(a, b, c, d, x[k+0], S41, 0xF4292244);
d = II(d, a, b, c, x[k+7], S42, 0x432AFF97);
c = II(c, d, a, b, x[k+14], S43, 0xAB9423A7);
b = II(b, c, d, a, x[k+5], S44, 0xFC93A039);
a = II(a, b, c, d, x[k+12], S41, 0x655B59C3);
d = II(d, a, b, c, x[k+3], S42, 0x8F0CCC92);
c = II(c, d, a, b, x[k+10], S43, 0xFFEFF47D);
b = II(b, c, d, a, x[k+1], S44, 0x85845DD1);
a = II(a, b, c, d, x[k+8], S41, 0x6FA87E4F);
d = II(d, a, b, c, x[k+15], S42, 0xFE2CE6E0);
c = II(c, d, a, b, x[k+6], S43, 0xA3014314);
b = II(b, c, d, a, x[k+13], S44, 0x4E0811A1);
a = II(a, b, c, d, x[k+4], S41, 0xF7537E82);
d = II(d, a, b, c, x[k+11], S42, 0xBD3AF235);
c = II(c, d, a, b, x[k+2], S43, 0x2AD7D2BB);
b = II(b, c, d, a, x[k+9], S44, 0xEB86D391);
a = addUnsigned(a, AA);
b = addUnsigned(b, BB);
c = addUnsigned(c, CC);
d = addUnsigned(d, DD);
}
var tempValue = wordToHex(a) + wordToHex(b) + wordToHex(c) + wordToHex(d);
return tempValue.toLowerCase();
}
});
})(jQuery);
 
jQuery.base64 = ( function( $ ) { 
  var _PADCHAR = "=",
    _ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",
    _VERSION = "";
  function _getbyte64( s, i ) {
    var idx = _ALPHA.indexOf( s.charAt( i ) );
    if ( idx === -1 ) {
      throw "Cannot decode base64";
    }
    return idx;
  } 
  function _decode( s ) {
    var pads = 0,
      i,
      b10,
      imax = s.length,
      x = [];
    s = String( s );   
    if ( imax === 0 ) {
      return s;
    }
    if ( imax % 4 !== 0 ) {
      throw "Cannot decode base64";
    }
    if ( s.charAt( imax - 1 ) === _PADCHAR ) {
      pads = 1;

      if ( s.charAt( imax - 2 ) === _PADCHAR ) {
        pads = 2;
      }
      imax -= 4;
    }
    for ( i = 0; i < imax; i += 4 ) {
      b10 = ( _getbyte64( s, i ) << 18 ) | ( _getbyte64( s, i + 1 ) << 12 ) | ( _getbyte64( s, i + 2 ) << 6 ) | _getbyte64( s, i + 3 );
      x.push( String.fromCharCode( b10 >> 16, ( b10 >> 8 ) & 0xff, b10 & 0xff ) );
    }
    switch ( pads ) {
      case 1:
        b10 = ( _getbyte64( s, i ) << 18 ) | ( _getbyte64( s, i + 1 ) << 12 ) | ( _getbyte64( s, i + 2 ) << 6 );
        x.push( String.fromCharCode( b10 >> 16, ( b10 >> 8 ) & 0xff ) );
        break;

      case 2:
        b10 = ( _getbyte64( s, i ) << 18) | ( _getbyte64( s, i + 1 ) << 12 );
        x.push( String.fromCharCode( b10 >> 16 ) );
        break;
    }
    return x.join( "" );
  } 
  function _getbyte( s, i ) {
    var x = s.charCodeAt( i );
    if ( x > 255 ) {
      throw "INVALID_CHARACTER_ERR: DOM Exception 5";
    }    
    return x;
  }
  function _encode( s ) {
    if ( arguments.length !== 1 ) {
      throw "SyntaxError: exactly one argument required";
    }
    s = String( s );
    var i,
      b10,
      x = [],
      imax = s.length - s.length % 3;
    if ( s.length === 0 ) {
      return s;
    }
    for ( i = 0; i < imax; i += 3 ) {
      b10 = ( _getbyte( s, i ) << 16 ) | ( _getbyte( s, i + 1 ) << 8 ) | _getbyte( s, i + 2 );
      x.push( _ALPHA.charAt( b10 >> 18 ) );
      x.push( _ALPHA.charAt( ( b10 >> 12 ) & 0x3F ) );
      x.push( _ALPHA.charAt( ( b10 >> 6 ) & 0x3f ) );
      x.push( _ALPHA.charAt( b10 & 0x3f ) );
    }
    switch ( s.length - imax ) {
      case 1:
        b10 = _getbyte( s, i ) << 16;
        x.push( _ALPHA.charAt( b10 >> 18 ) + _ALPHA.charAt( ( b10 >> 12 ) & 0x3F ) + _PADCHAR + _PADCHAR );
        break;
      case 2:
        b10 = ( _getbyte( s, i ) << 16 ) | ( _getbyte( s, i + 1 ) << 8 );
        x.push( _ALPHA.charAt( b10 >> 18 ) + _ALPHA.charAt( ( b10 >> 12 ) & 0x3F ) + _ALPHA.charAt( ( b10 >> 6 ) & 0x3f ) + _PADCHAR );
        break;
    }
    return x.join( "" );
  }
  return {
    decode: _decode,
    encode: _encode,
    VERSION: _VERSION
  };     
}( jQuery ) );

!function(t,e){"function"==typeof define&&define.amd?define(["exports"],e):e("object"==typeof exports&&"string"!=typeof exports.nodeName?module.exports:t)}(this,function(t){function e(t,e,i){null!=t&&("number"==typeof t?this.fromNumber(t,e,i):null==e&&"string"!=typeof t?this.fromString(t,256):this.fromString(t,e))}function i(){return new e(null)}function r(t,e,i,r,s,n){for(;--n>=0;){var o=e*this[t++]+i[r]+s;s=Math.floor(o/67108864),i[r++]=67108863&o}return s}function s(t,e,i,r,s,n){for(var o=32767&e,h=e>>15;--n>=0;){var a=32767&this[t],u=this[t++]>>15,c=h*a+u*o;a=o*a+((32767&c)<<15)+i[r]+(1073741823&s),s=(a>>>30)+(c>>>15)+h*u+(s>>>30),i[r++]=1073741823&a}return s}function n(t,e,i,r,s,n){for(var o=16383&e,h=e>>14;--n>=0;){var a=16383&this[t],u=this[t++]>>14,c=h*a+u*o;a=o*a+((16383&c)<<14)+i[r]+s,s=(a>>28)+(c>>14)+h*u,i[r++]=268435455&a}return s}function o(t){return Be.charAt(t)}function h(t,e){var i=Ke[t.charCodeAt(e)];return null==i?-1:i}function a(t){for(var e=this.t-1;e>=0;--e)t[e]=this[e];t.t=this.t,t.s=this.s}function u(t){this.t=1,this.s=0>t?-1:0,t>0?this[0]=t:-1>t?this[0]=t+this.DV:this.t=0}function c(t){var e=i();return e.fromInt(t),e}function f(t,i){var r;if(16==i)r=4;else if(8==i)r=3;else if(256==i)r=8;else if(2==i)r=1;else if(32==i)r=5;else{if(4!=i)return void this.fromRadix(t,i);r=2}this.t=0,this.s=0;for(var s=t.length,n=!1,o=0;--s>=0;){var a=8==r?255&t[s]:h(t,s);0>a?"-"==t.charAt(s)&&(n=!0):(n=!1,0==o?this[this.t++]=a:o+r>this.DB?(this[this.t-1]|=(a&(1<<this.DB-o)-1)<<o,this[this.t++]=a>>this.DB-o):this[this.t-1]|=a<<o,o+=r,o>=this.DB&&(o-=this.DB))}8==r&&0!=(128&t[0])&&(this.s=-1,o>0&&(this[this.t-1]|=(1<<this.DB-o)-1<<o)),this.clamp(),n&&e.ZERO.subTo(this,this)}function p(){for(var t=this.s&this.DM;this.t>0&&this[this.t-1]==t;)--this.t}function l(t){if(this.s<0)return"-"+this.negate().toString(t);var e;if(16==t)e=4;else if(8==t)e=3;else if(2==t)e=1;else if(32==t)e=5;else{if(4!=t)return this.toRadix(t);e=2}var i,r=(1<<e)-1,s=!1,n="",h=this.t,a=this.DB-h*this.DB%e;if(h-- >0)for(a<this.DB&&(i=this[h]>>a)>0&&(s=!0,n=o(i));h>=0;)e>a?(i=(this[h]&(1<<a)-1)<<e-a,i|=this[--h]>>(a+=this.DB-e)):(i=this[h]>>(a-=e)&r,0>=a&&(a+=this.DB,--h)),i>0&&(s=!0),s&&(n+=o(i));return s?n:"0"}function d(){var t=i();return e.ZERO.subTo(this,t),t}function g(){return this.s<0?this.negate():this}function m(t){var e=this.s-t.s;if(0!=e)return e;var i=this.t;if(e=i-t.t,0!=e)return this.s<0?-e:e;for(;--i>=0;)if(0!=(e=this[i]-t[i]))return e;return 0}function y(t){var e,i=1;return 0!=(e=t>>>16)&&(t=e,i+=16),0!=(e=t>>8)&&(t=e,i+=8),0!=(e=t>>4)&&(t=e,i+=4),0!=(e=t>>2)&&(t=e,i+=2),0!=(e=t>>1)&&(t=e,i+=1),i}function b(){return this.t<=0?0:this.DB*(this.t-1)+y(this[this.t-1]^this.s&this.DM)}function T(t,e){var i;for(i=this.t-1;i>=0;--i)e[i+t]=this[i];for(i=t-1;i>=0;--i)e[i]=0;e.t=this.t+t,e.s=this.s}function S(t,e){for(var i=t;i<this.t;++i)e[i-t]=this[i];e.t=Math.max(this.t-t,0),e.s=this.s}function R(t,e){var i,r=t%this.DB,s=this.DB-r,n=(1<<s)-1,o=Math.floor(t/this.DB),h=this.s<<r&this.DM;for(i=this.t-1;i>=0;--i)e[i+o+1]=this[i]>>s|h,h=(this[i]&n)<<r;for(i=o-1;i>=0;--i)e[i]=0;e[o]=h,e.t=this.t+o+1,e.s=this.s,e.clamp()}function E(t,e){e.s=this.s;var i=Math.floor(t/this.DB);if(i>=this.t)return void(e.t=0);var r=t%this.DB,s=this.DB-r,n=(1<<r)-1;e[0]=this[i]>>r;for(var o=i+1;o<this.t;++o)e[o-i-1]|=(this[o]&n)<<s,e[o-i]=this[o]>>r;r>0&&(e[this.t-i-1]|=(this.s&n)<<s),e.t=this.t-i,e.clamp()}function D(t,e){for(var i=0,r=0,s=Math.min(t.t,this.t);s>i;)r+=this[i]-t[i],e[i++]=r&this.DM,r>>=this.DB;if(t.t<this.t){for(r-=t.s;i<this.t;)r+=this[i],e[i++]=r&this.DM,r>>=this.DB;r+=this.s}else{for(r+=this.s;i<t.t;)r-=t[i],e[i++]=r&this.DM,r>>=this.DB;r-=t.s}e.s=0>r?-1:0,-1>r?e[i++]=this.DV+r:r>0&&(e[i++]=r),e.t=i,e.clamp()}function w(t,i){var r=this.abs(),s=t.abs(),n=r.t;for(i.t=n+s.t;--n>=0;)i[n]=0;for(n=0;n<s.t;++n)i[n+r.t]=r.am(0,s[n],i,n,0,r.t);i.s=0,i.clamp(),this.s!=t.s&&e.ZERO.subTo(i,i)}function x(t){for(var e=this.abs(),i=t.t=2*e.t;--i>=0;)t[i]=0;for(i=0;i<e.t-1;++i){var r=e.am(i,e[i],t,2*i,0,1);(t[i+e.t]+=e.am(i+1,2*e[i],t,2*i+1,r,e.t-i-1))>=e.DV&&(t[i+e.t]-=e.DV,t[i+e.t+1]=1)}t.t>0&&(t[t.t-1]+=e.am(i,e[i],t,2*i,0,1)),t.s=0,t.clamp()}function B(t,r,s){var n=t.abs();if(!(n.t<=0)){var o=this.abs();if(o.t<n.t)return null!=r&&r.fromInt(0),void(null!=s&&this.copyTo(s));null==s&&(s=i());var h=i(),a=this.s,u=t.s,c=this.DB-y(n[n.t-1]);c>0?(n.lShiftTo(c,h),o.lShiftTo(c,s)):(n.copyTo(h),o.copyTo(s));var f=h.t,p=h[f-1];if(0!=p){var l=p*(1<<this.F1)+(f>1?h[f-2]>>this.F2:0),d=this.FV/l,g=(1<<this.F1)/l,m=1<<this.F2,v=s.t,b=v-f,T=null==r?i():r;for(h.dlShiftTo(b,T),s.compareTo(T)>=0&&(s[s.t++]=1,s.subTo(T,s)),e.ONE.dlShiftTo(f,T),T.subTo(h,h);h.t<f;)h[h.t++]=0;for(;--b>=0;){var S=s[--v]==p?this.DM:Math.floor(s[v]*d+(s[v-1]+m)*g);if((s[v]+=h.am(0,S,s,b,0,f))<S)for(h.dlShiftTo(b,T),s.subTo(T,s);s[v]<--S;)s.subTo(T,s)}null!=r&&(s.drShiftTo(f,r),a!=u&&e.ZERO.subTo(r,r)),s.t=f,s.clamp(),c>0&&s.rShiftTo(c,s),0>a&&e.ZERO.subTo(s,s)}}}function K(t){var r=i();return this.abs().divRemTo(t,null,r),this.s<0&&r.compareTo(e.ZERO)>0&&t.subTo(r,r),r}function A(t){this.m=t}function U(t){return t.s<0||t.compareTo(this.m)>=0?t.mod(this.m):t}function O(t){return t}function V(t){t.divRemTo(this.m,null,t)}function N(t,e,i){t.multiplyTo(e,i),this.reduce(i)}function J(t,e){t.squareTo(e),this.reduce(e)}function I(){if(this.t<1)return 0;var t=this[0];if(0==(1&t))return 0;var e=3&t;return e=e*(2-(15&t)*e)&15,e=e*(2-(255&t)*e)&255,e=e*(2-((65535&t)*e&65535))&65535,e=e*(2-t*e%this.DV)%this.DV,e>0?this.DV-e:-e}function P(t){this.m=t,this.mp=t.invDigit(),this.mpl=32767&this.mp,this.mph=this.mp>>15,this.um=(1<<t.DB-15)-1,this.mt2=2*t.t}function M(t){var r=i();return t.abs().dlShiftTo(this.m.t,r),r.divRemTo(this.m,null,r),t.s<0&&r.compareTo(e.ZERO)>0&&this.m.subTo(r,r),r}function L(t){var e=i();return t.copyTo(e),this.reduce(e),e}function q(t){for(;t.t<=this.mt2;)t[t.t++]=0;for(var e=0;e<this.m.t;++e){var i=32767&t[e],r=i*this.mpl+((i*this.mph+(t[e]>>15)*this.mpl&this.um)<<15)&t.DM;for(i=e+this.m.t,t[i]+=this.m.am(0,r,t,e,0,this.m.t);t[i]>=t.DV;)t[i]-=t.DV,t[++i]++}t.clamp(),t.drShiftTo(this.m.t,t),t.compareTo(this.m)>=0&&t.subTo(this.m,t)}function C(t,e){t.squareTo(e),this.reduce(e)}function H(t,e,i){t.multiplyTo(e,i),this.reduce(i)}function j(){return 0==(this.t>0?1&this[0]:this.s)}function k(t,r){if(t>4294967295||1>t)return e.ONE;var s=i(),n=i(),o=r.convert(this),h=y(t)-1;for(o.copyTo(s);--h>=0;)if(r.sqrTo(s,n),(t&1<<h)>0)r.mulTo(n,o,s);else{var a=s;s=n,n=a}return r.revert(s)}function F(t,e){var i;return i=256>t||e.isEven()?new A(e):new P(e),this.exp(t,i)}
function _(){var t=i();return this.copyTo(t),t}function z(){if(this.s<0){if(1==this.t)return this[0]-this.DV;if(0==this.t)return-1}else{if(1==this.t)return this[0];if(0==this.t)return 0}return(this[1]&(1<<32-this.DB)-1)<<this.DB|this[0]}function Z(){return 0==this.t?this.s:this[0]<<24>>24}function G(){return 0==this.t?this.s:this[0]<<16>>16}function $(t){return Math.floor(Math.LN2*this.DB/Math.log(t))}function Y(){return this.s<0?-1:this.t<=0||1==this.t&&this[0]<=0?0:1}function W(t){if(null==t&&(t=10),0==this.signum()||2>t||t>36)return"0";var e=this.chunkSize(t),r=Math.pow(t,e),s=c(r),n=i(),o=i(),h="";for(this.divRemTo(s,n,o);n.signum()>0;)h=(r+o.intValue()).toString(t).substr(1)+h,n.divRemTo(s,n,o);return o.intValue().toString(t)+h}function Q(t,i){this.fromInt(0),null==i&&(i=10);for(var r=this.chunkSize(i),s=Math.pow(i,r),n=!1,o=0,a=0,u=0;u<t.length;++u){var c=h(t,u);0>c?"-"==t.charAt(u)&&0==this.signum()&&(n=!0):(a=i*a+c,++o>=r&&(this.dMultiply(s),this.dAddOffset(a,0),o=0,a=0))}o>0&&(this.dMultiply(Math.pow(i,o)),this.dAddOffset(a,0)),n&&e.ZERO.subTo(this,this)}function X(t,i,r){if("number"==typeof i)if(2>t)this.fromInt(1);else for(this.fromNumber(t,r),this.testBit(t-1)||this.bitwiseTo(e.ONE.shiftLeft(t-1),ht,this),this.isEven()&&this.dAddOffset(1,0);!this.isProbablePrime(i);)this.dAddOffset(2,0),this.bitLength()>t&&this.subTo(e.ONE.shiftLeft(t-1),this);else{var s=new Array,n=7&t;s.length=(t>>3)+1,i.nextBytes(s),n>0?s[0]&=(1<<n)-1:s[0]=0,this.fromString(s,256)}}function tt(){var t=this.t,e=new Array;e[0]=this.s;var i,r=this.DB-t*this.DB%8,s=0;if(t-- >0)for(r<this.DB&&(i=this[t]>>r)!=(this.s&this.DM)>>r&&(e[s++]=i|this.s<<this.DB-r);t>=0;)8>r?(i=(this[t]&(1<<r)-1)<<8-r,i|=this[--t]>>(r+=this.DB-8)):(i=this[t]>>(r-=8)&255,0>=r&&(r+=this.DB,--t)),0!=(128&i)&&(i|=-256),0==s&&(128&this.s)!=(128&i)&&++s,(s>0||i!=this.s)&&(e[s++]=i);return e}function et(t){return 0==this.compareTo(t)}function it(t){return this.compareTo(t)<0?this:t}function rt(t){return this.compareTo(t)>0?this:t}function st(t,e,i){var r,s,n=Math.min(t.t,this.t);for(r=0;n>r;++r)i[r]=e(this[r],t[r]);if(t.t<this.t){for(s=t.s&this.DM,r=n;r<this.t;++r)i[r]=e(this[r],s);i.t=this.t}else{for(s=this.s&this.DM,r=n;r<t.t;++r)i[r]=e(s,t[r]);i.t=t.t}i.s=e(this.s,t.s),i.clamp()}function nt(t,e){return t&e}function ot(t){var e=i();return this.bitwiseTo(t,nt,e),e}function ht(t,e){return t|e}function at(t){var e=i();return this.bitwiseTo(t,ht,e),e}function ut(t,e){return t^e}function ct(t){var e=i();return this.bitwiseTo(t,ut,e),e}function ft(t,e){return t&~e}function pt(t){var e=i();return this.bitwiseTo(t,ft,e),e}function lt(){for(var t=i(),e=0;e<this.t;++e)t[e]=this.DM&~this[e];return t.t=this.t,t.s=~this.s,t}function dt(t){var e=i();return 0>t?this.rShiftTo(-t,e):this.lShiftTo(t,e),e}function gt(t){var e=i();return 0>t?this.lShiftTo(-t,e):this.rShiftTo(t,e),e}function mt(t){if(0==t)return-1;var e=0;return 0==(65535&t)&&(t>>=16,e+=16),0==(255&t)&&(t>>=8,e+=8),0==(15&t)&&(t>>=4,e+=4),0==(3&t)&&(t>>=2,e+=2),0==(1&t)&&++e,e}function yt(){for(var t=0;t<this.t;++t)if(0!=this[t])return t*this.DB+mt(this[t]);return this.s<0?this.t*this.DB:-1}function vt(t){for(var e=0;0!=t;)t&=t-1,++e;return e}function bt(){for(var t=0,e=this.s&this.DM,i=0;i<this.t;++i)t+=vt(this[i]^e);return t}function Tt(t){var e=Math.floor(t/this.DB);return e>=this.t?0!=this.s:0!=(this[e]&1<<t%this.DB)}function St(t,i){var r=e.ONE.shiftLeft(t);return this.bitwiseTo(r,i,r),r}function Rt(t){return this.changeBit(t,ht)}function Et(t){return this.changeBit(t,ft)}function Dt(t){return this.changeBit(t,ut)}function wt(t,e){for(var i=0,r=0,s=Math.min(t.t,this.t);s>i;)r+=this[i]+t[i],e[i++]=r&this.DM,r>>=this.DB;if(t.t<this.t){for(r+=t.s;i<this.t;)r+=this[i],e[i++]=r&this.DM,r>>=this.DB;r+=this.s}else{for(r+=this.s;i<t.t;)r+=t[i],e[i++]=r&this.DM,r>>=this.DB;r+=t.s}e.s=0>r?-1:0,r>0?e[i++]=r:-1>r&&(e[i++]=this.DV+r),e.t=i,e.clamp()}function xt(t){var e=i();return this.addTo(t,e),e}function Bt(t){var e=i();return this.subTo(t,e),e}function Kt(t){var e=i();return this.multiplyTo(t,e),e}function At(){var t=i();return this.squareTo(t),t}function Ut(t){var e=i();return this.divRemTo(t,e,null),e}function Ot(t){var e=i();return this.divRemTo(t,null,e),e}function Vt(t){var e=i(),r=i();return this.divRemTo(t,e,r),new Array(e,r)}function Nt(t){this[this.t]=this.am(0,t-1,this,0,0,this.t),++this.t,this.clamp()}function Jt(t,e){if(0!=t){for(;this.t<=e;)this[this.t++]=0;for(this[e]+=t;this[e]>=this.DV;)this[e]-=this.DV,++e>=this.t&&(this[this.t++]=0),++this[e]}}function It(){}function Pt(t){return t}function Mt(t,e,i){t.multiplyTo(e,i)}function Lt(t,e){t.squareTo(e)}function qt(t){return this.exp(t,new It)}function Ct(t,e,i){var r=Math.min(this.t+t.t,e);for(i.s=0,i.t=r;r>0;)i[--r]=0;var s;for(s=i.t-this.t;s>r;++r)i[r+this.t]=this.am(0,t[r],i,r,0,this.t);for(s=Math.min(t.t,e);s>r;++r)this.am(0,t[r],i,r,0,e-r);i.clamp()}function Ht(t,e,i){--e;var r=i.t=this.t+t.t-e;for(i.s=0;--r>=0;)i[r]=0;for(r=Math.max(e-this.t,0);r<t.t;++r)i[this.t+r-e]=this.am(e-r,t[r],i,0,0,this.t+r-e);i.clamp(),i.drShiftTo(1,i)}function jt(t){this.r2=i(),this.q3=i(),e.ONE.dlShiftTo(2*t.t,this.r2),this.mu=this.r2.divide(t),this.m=t}function kt(t){if(t.s<0||t.t>2*this.m.t)return t.mod(this.m);if(t.compareTo(this.m)<0)return t;var e=i();return t.copyTo(e),this.reduce(e),e}function Ft(t){return t}function _t(t){for(t.drShiftTo(this.m.t-1,this.r2),t.t>this.m.t+1&&(t.t=this.m.t+1,t.clamp()),this.mu.multiplyUpperTo(this.r2,this.m.t+1,this.q3),this.m.multiplyLowerTo(this.q3,this.m.t+1,this.r2);t.compareTo(this.r2)<0;)t.dAddOffset(1,this.m.t+1);for(t.subTo(this.r2,t);t.compareTo(this.m)>=0;)t.subTo(this.m,t)}function zt(t,e){t.squareTo(e),this.reduce(e)}function Zt(t,e,i){t.multiplyTo(e,i),this.reduce(i)}function Gt(t,e){var r,s,n=t.bitLength(),o=c(1);if(0>=n)return o;r=18>n?1:48>n?3:144>n?4:768>n?5:6,s=8>n?new A(e):e.isEven()?new jt(e):new P(e);var h=new Array,a=3,u=r-1,f=(1<<r)-1;if(h[1]=s.convert(this),r>1){var p=i();for(s.sqrTo(h[1],p);f>=a;)h[a]=i(),s.mulTo(p,h[a-2],h[a]),a+=2}var l,d,g=t.t-1,m=!0,v=i();for(n=y(t[g])-1;g>=0;){for(n>=u?l=t[g]>>n-u&f:(l=(t[g]&(1<<n+1)-1)<<u-n,g>0&&(l|=t[g-1]>>this.DB+n-u)),a=r;0==(1&l);)l>>=1,--a;if((n-=a)<0&&(n+=this.DB,--g),m)h[l].copyTo(o),m=!1;else{for(;a>1;)s.sqrTo(o,v),s.sqrTo(v,o),a-=2;a>0?s.sqrTo(o,v):(d=o,o=v,v=d),s.mulTo(v,h[l],o)}for(;g>=0&&0==(t[g]&1<<n);)s.sqrTo(o,v),d=o,o=v,v=d,--n<0&&(n=this.DB-1,--g)}return s.revert(o)}function $t(t){var e=this.s<0?this.negate():this.clone(),i=t.s<0?t.negate():t.clone();if(e.compareTo(i)<0){var r=e;e=i,i=r}var s=e.getLowestSetBit(),n=i.getLowestSetBit();if(0>n)return e;for(n>s&&(n=s),n>0&&(e.rShiftTo(n,e),i.rShiftTo(n,i));e.signum()>0;)(s=e.getLowestSetBit())>0&&e.rShiftTo(s,e),(s=i.getLowestSetBit())>0&&i.rShiftTo(s,i),e.compareTo(i)>=0?(e.subTo(i,e),e.rShiftTo(1,e)):(i.subTo(e,i),i.rShiftTo(1,i));return n>0&&i.lShiftTo(n,i),i}function Yt(t){if(0>=t)return 0;var e=this.DV%t,i=this.s<0?t-1:0;if(this.t>0)if(0==e)i=this[0]%t;else for(var r=this.t-1;r>=0;--r)i=(e*i+this[r])%t;return i}function Wt(t){var i=t.isEven();if(this.isEven()&&i||0==t.signum())return e.ZERO;for(var r=t.clone(),s=this.clone(),n=c(1),o=c(0),h=c(0),a=c(1);0!=r.signum();){for(;r.isEven();)r.rShiftTo(1,r),i?(n.isEven()&&o.isEven()||(n.addTo(this,n),o.subTo(t,o)),n.rShiftTo(1,n)):o.isEven()||o.subTo(t,o),o.rShiftTo(1,o);for(;s.isEven();)s.rShiftTo(1,s),i?(h.isEven()&&a.isEven()||(h.addTo(this,h),a.subTo(t,a)),h.rShiftTo(1,h)):a.isEven()||a.subTo(t,a),a.rShiftTo(1,a);r.compareTo(s)>=0?(r.subTo(s,r),i&&n.subTo(h,n),o.subTo(a,o)):(s.subTo(r,s),i&&h.subTo(n,h),a.subTo(o,a))}return 0!=s.compareTo(e.ONE)?e.ZERO:a.compareTo(t)>=0?a.subtract(t):a.signum()<0?(a.addTo(t,a),a.signum()<0?a.add(t):a):a}function Qt(t){var e,i=this.abs();if(1==i.t&&i[0]<=Ae[Ae.length-1]){for(e=0;e<Ae.length;++e)if(i[0]==Ae[e])return!0;return!1}if(i.isEven())return!1;for(e=1;e<Ae.length;){for(var r=Ae[e],s=e+1;s<Ae.length&&Ue>r;)r*=Ae[s++];for(r=i.modInt(r);s>e;)if(r%Ae[e++]==0)return!1}return i.millerRabin(t)}function Xt(t){var r=this.subtract(e.ONE),s=r.getLowestSetBit();if(0>=s)return!1;var n=r.shiftRight(s);t=t+1>>1,t>Ae.length&&(t=Ae.length);for(var o=i(),h=0;t>h;++h){o.fromInt(Ae[Math.floor(Math.random()*Ae.length)]);var a=o.modPow(n,this);if(0!=a.compareTo(e.ONE)&&0!=a.compareTo(r)){for(var u=1;u++<s&&0!=a.compareTo(r);)if(a=a.modPowInt(2,this),0==a.compareTo(e.ONE))return!1;if(0!=a.compareTo(r))return!1}}return!0}function te(){this.i=0,this.j=0,this.S=new Array}function ee(t){var e,i,r;for(e=0;256>e;++e)this.S[e]=e;for(i=0,e=0;256>e;++e)i=i+this.S[e]+t[e%t.length]&255,r=this.S[e],this.S[e]=this.S[i],this.S[i]=r;this.i=0,this.j=0}function ie(){var t;return this.i=this.i+1&255,this.j=this.j+this.S[this.i]&255,t=this.S[this.i],this.S[this.i]=this.S[this.j],this.S[this.j]=t,this.S[t+this.S[this.i]&255]}function re(){return new te}function se(){if(null==Oe){for(Oe=re();Je>Ne;){var t=Math.floor(65536*Math.random());Ve[Ne++]=255&t}for(Oe.init(Ve),Ne=0;Ne<Ve.length;++Ne)Ve[Ne]=0;Ne=0}return Oe.next()}function ne(t){var e;for(e=0;e<t.length;++e)t[e]=se()}function oe(){}function he(t,i){return new e(t,i)}function ae(t,i){if(i<t.length+11)return console.error("Message too long for RSA"),null;for(var r=new Array,s=t.length-1;s>=0&&i>0;){var n=t.charCodeAt(s--);128>n?r[--i]=n:n>127&&2048>n?(r[--i]=63&n|128,r[--i]=n>>6|192):(r[--i]=63&n|128,r[--i]=n>>6&63|128,r[--i]=n>>12|224)}r[--i]=0;for(var o=new oe,h=new Array;i>2;){for(h[0]=0;0==h[0];)o.nextBytes(h);r[--i]=h[0]}return r[--i]=2,r[--i]=0,new e(r)}function ue(){this.n=null,this.e=0,this.d=null,this.p=null,this.q=null,this.dmp1=null,this.dmq1=null,this.coeff=null}function ce(t,e){null!=t&&null!=e&&t.length>0&&e.length>0?(this.n=he(t,16),this.e=parseInt(e,16)):console.error("Invalid RSA public key")}function fe(t){return t.modPowInt(this.e,this.n)}function pe(t){var e=ae(t,this.n.bitLength()+7>>3);if(null==e)return null;var i=this.doPublic(e);if(null==i)return null;var r=i.toString(16);return 0==(1&r.length)?r:"0"+r}function le(t,e){for(var i=t.toByteArray(),r=0;r<i.length&&0==i[r];)++r;if(i.length-r!=e-1||2!=i[r])return null;for(++r;0!=i[r];)if(++r>=i.length)return null;for(var s="";++r<i.length;){var n=255&i[r];128>n?s+=String.fromCharCode(n):n>191&&224>n?(s+=String.fromCharCode((31&n)<<6|63&i[r+1]),++r):(s+=String.fromCharCode((15&n)<<12|(63&i[r+1])<<6|63&i[r+2]),r+=2)}return s}function de(t,e,i){null!=t&&null!=e&&t.length>0&&e.length>0?(this.n=he(t,16),this.e=parseInt(e,16),this.d=he(i,16)):console.error("Invalid RSA private key")}function ge(t,e,i,r,s,n,o,h){null!=t&&null!=e&&t.length>0&&e.length>0?(this.n=he(t,16),this.e=parseInt(e,16),this.d=he(i,16),this.p=he(r,16),this.q=he(s,16),this.dmp1=he(n,16),this.dmq1=he(o,16),this.coeff=he(h,16)):console.error("Invalid RSA private key")}function me(t,i){var r=new oe,s=t>>1;this.e=parseInt(i,16);for(var n=new e(i,16);;){for(;this.p=new e(t-s,1,r),0!=this.p.subtract(e.ONE).gcd(n).compareTo(e.ONE)||!this.p.isProbablePrime(10););for(;this.q=new e(s,1,r),0!=this.q.subtract(e.ONE).gcd(n).compareTo(e.ONE)||!this.q.isProbablePrime(10););if(this.p.compareTo(this.q)<=0){var o=this.p;this.p=this.q,this.q=o}var h=this.p.subtract(e.ONE),a=this.q.subtract(e.ONE),u=h.multiply(a);if(0==u.gcd(n).compareTo(e.ONE)){this.n=this.p.multiply(this.q),this.d=n.modInverse(u),this.dmp1=this.d.mod(h),this.dmq1=this.d.mod(a),this.coeff=this.q.modInverse(this.p);break}}}function ye(t){if(null==this.p||null==this.q)return t.modPow(this.d,this.n);for(var e=t.mod(this.p).modPow(this.dmp1,this.p),i=t.mod(this.q).modPow(this.dmq1,this.q);e.compareTo(i)<0;)e=e.add(this.p);return e.subtract(i).multiply(this.coeff).mod(this.p).multiply(this.q).add(i)}function ve(t){var e=he(t,16),i=this.doPrivate(e);return null==i?null:le(i,this.n.bitLength()+7>>3)}function be(t){var e,i,r="";for(e=0;e+3<=t.length;e+=3)i=parseInt(t.substring(e,e+3),16),r+=Le.charAt(i>>6)+Le.charAt(63&i);for(e+1==t.length?(i=parseInt(t.substring(e,e+1),16),r+=Le.charAt(i<<2)):e+2==t.length&&(i=parseInt(t.substring(e,e+2),16),r+=Le.charAt(i>>2)+Le.charAt((3&i)<<4));(3&r.length)>0;)r+=qe;return r}function Te(t){var e,i,r="",s=0;for(e=0;e<t.length&&t.charAt(e)!=qe;++e)v=Le.indexOf(t.charAt(e)),v<0||(0==s?(r+=o(v>>2),i=3&v,s=1):1==s?(r+=o(i<<2|v>>4),i=15&v,s=2):2==s?(r+=o(i),r+=o(v>>2),i=3&v,s=3):(r+=o(i<<2|v>>4),r+=o(15&v),s=0));return 1==s&&(r+=o(i<<2)),r}
var Se,Re=0xdeadbeefcafe,Ee=15715070==(16777215&Re);Ee&&"Microsoft Internet Explorer"==navigator.appName?(e.prototype.am=s,Se=30):Ee&&"Netscape"!=navigator.appName?(e.prototype.am=r,Se=26):(e.prototype.am=n,Se=28),e.prototype.DB=Se,e.prototype.DM=(1<<Se)-1,e.prototype.DV=1<<Se;var De=52;e.prototype.FV=Math.pow(2,De),e.prototype.F1=De-Se,e.prototype.F2=2*Se-De;var we,xe,Be="0123456789abcdefghijklmnopqrstuvwxyz",Ke=new Array;for(we="0".charCodeAt(0),xe=0;9>=xe;++xe)Ke[we++]=xe;for(we="a".charCodeAt(0),xe=10;36>xe;++xe)Ke[we++]=xe;for(we="A".charCodeAt(0),xe=10;36>xe;++xe)Ke[we++]=xe;A.prototype.convert=U,A.prototype.revert=O,A.prototype.reduce=V,A.prototype.mulTo=N,A.prototype.sqrTo=J,P.prototype.convert=M,P.prototype.revert=L,P.prototype.reduce=q,P.prototype.mulTo=H,P.prototype.sqrTo=C,e.prototype.copyTo=a,e.prototype.fromInt=u,e.prototype.fromString=f,e.prototype.clamp=p,e.prototype.dlShiftTo=T,e.prototype.drShiftTo=S,e.prototype.lShiftTo=R,e.prototype.rShiftTo=E,e.prototype.subTo=D,e.prototype.multiplyTo=w,e.prototype.squareTo=x,e.prototype.divRemTo=B,e.prototype.invDigit=I,e.prototype.isEven=j,e.prototype.exp=k,e.prototype.toString=l,e.prototype.negate=d,e.prototype.abs=g,e.prototype.compareTo=m,e.prototype.bitLength=b,e.prototype.mod=K,e.prototype.modPowInt=F,e.ZERO=c(0),e.ONE=c(1),It.prototype.convert=Pt,It.prototype.revert=Pt,It.prototype.mulTo=Mt,It.prototype.sqrTo=Lt,jt.prototype.convert=kt,jt.prototype.revert=Ft,jt.prototype.reduce=_t,jt.prototype.mulTo=Zt,jt.prototype.sqrTo=zt;var Ae=[2,3,5,7,11,13,17,19,23,29,31,37,41,43,47,53,59,61,67,71,73,79,83,89,97,101,103,107,109,113,127,131,137,139,149,151,157,163,167,173,179,181,191,193,197,199,211,223,227,229,233,239,241,251,257,263,269,271,277,281,283,293,307,311,313,317,331,337,347,349,353,359,367,373,379,383,389,397,401,409,419,421,431,433,439,443,449,457,461,463,467,479,487,491,499,503,509,521,523,541,547,557,563,569,571,577,587,593,599,601,607,613,617,619,631,641,643,647,653,659,661,673,677,683,691,701,709,719,727,733,739,743,751,757,761,769,773,787,797,809,811,821,823,827,829,839,853,857,859,863,877,881,883,887,907,911,919,929,937,941,947,953,967,971,977,983,991,997],Ue=(1<<26)/Ae[Ae.length-1];e.prototype.chunkSize=$,e.prototype.toRadix=W,e.prototype.fromRadix=Q,e.prototype.fromNumber=X,e.prototype.bitwiseTo=st,e.prototype.changeBit=St,e.prototype.addTo=wt,e.prototype.dMultiply=Nt,e.prototype.dAddOffset=Jt,e.prototype.multiplyLowerTo=Ct,e.prototype.multiplyUpperTo=Ht,e.prototype.modInt=Yt,e.prototype.millerRabin=Xt,e.prototype.clone=_,e.prototype.intValue=z,e.prototype.byteValue=Z,e.prototype.shortValue=G,e.prototype.signum=Y,e.prototype.toByteArray=tt,e.prototype.equals=et,e.prototype.min=it,e.prototype.max=rt,e.prototype.and=ot,e.prototype.or=at,e.prototype.xor=ct,e.prototype.andNot=pt,e.prototype.not=lt,e.prototype.shiftLeft=dt,e.prototype.shiftRight=gt,e.prototype.getLowestSetBit=yt,e.prototype.bitCount=bt,e.prototype.testBit=Tt,e.prototype.setBit=Rt,e.prototype.clearBit=Et,e.prototype.flipBit=Dt,e.prototype.add=xt,e.prototype.subtract=Bt,e.prototype.multiply=Kt,e.prototype.divide=Ut,e.prototype.remainder=Ot,e.prototype.divideAndRemainder=Vt,e.prototype.modPow=Gt,e.prototype.modInverse=Wt,e.prototype.pow=qt,e.prototype.gcd=$t,e.prototype.isProbablePrime=Qt,e.prototype.square=At,te.prototype.init=ee,te.prototype.next=ie;var Oe,Ve,Ne,Je=256;if(null==Ve){Ve=new Array,Ne=0;var Ie;if(window.crypto&&window.crypto.getRandomValues){var Pe=new Uint32Array(256);for(window.crypto.getRandomValues(Pe),Ie=0;Ie<Pe.length;++Ie)Ve[Ne++]=255&Pe[Ie]}var Me=function(t){if(this.count=this.count||0,this.count>=256||Ne>=Je)return void(window.removeEventListener?window.removeEventListener("mousemove",Me,!1):window.detachEvent&&window.detachEvent("onmousemove",Me));try{var e=t.x+t.y;Ve[Ne++]=255&e,this.count+=1}catch(i){}};window.addEventListener?window.addEventListener("mousemove",Me,!1):window.attachEvent&&window.attachEvent("onmousemove",Me)}oe.prototype.nextBytes=ne,ue.prototype.doPublic=fe,ue.prototype.setPublic=ce,ue.prototype.encrypt=pe,ue.prototype.doPrivate=ye,ue.prototype.setPrivate=de,ue.prototype.setPrivateEx=ge,ue.prototype.generate=me,ue.prototype.decrypt=ve,
function(){var t=function(t,r,s){var n=new oe,o=t>>1;this.e=parseInt(r,16);var h=new e(r,16),a=this,u=function(){var r=function(){if(a.p.compareTo(a.q)<=0){var t=a.p;a.p=a.q,a.q=t}var i=a.p.subtract(e.ONE),r=a.q.subtract(e.ONE),n=i.multiply(r);0==n.gcd(h).compareTo(e.ONE)?(a.n=a.p.multiply(a.q),a.d=h.modInverse(n),a.dmp1=a.d.mod(i),a.dmq1=a.d.mod(r),a.coeff=a.q.modInverse(a.p),setTimeout(function(){s()},0)):setTimeout(u,0)},c=function(){a.q=i(),a.q.fromNumberAsync(o,1,n,function(){a.q.subtract(e.ONE).gcda(h,function(t){0==t.compareTo(e.ONE)&&a.q.isProbablePrime(10)?setTimeout(r,0):setTimeout(c,0)})})},f=function(){a.p=i(),a.p.fromNumberAsync(t-o,1,n,function(){a.p.subtract(e.ONE).gcda(h,function(t){0==t.compareTo(e.ONE)&&a.p.isProbablePrime(10)?setTimeout(c,0):setTimeout(f,0)})})};setTimeout(f,0)};setTimeout(u,0)};ue.prototype.generateAsync=t;var r=function(t,e){var i=this.s<0?this.negate():this.clone(),r=t.s<0?t.negate():t.clone();if(i.compareTo(r)<0){var s=i;i=r,r=s}var n=i.getLowestSetBit(),o=r.getLowestSetBit();if(0>o)return void e(i);o>n&&(o=n),o>0&&(i.rShiftTo(o,i),r.rShiftTo(o,r));var h=function(){(n=i.getLowestSetBit())>0&&i.rShiftTo(n,i),(n=r.getLowestSetBit())>0&&r.rShiftTo(n,r),i.compareTo(r)>=0?(i.subTo(r,i),i.rShiftTo(1,i)):(r.subTo(i,r),r.rShiftTo(1,r)),i.signum()>0?setTimeout(h,0):(o>0&&r.lShiftTo(o,r),setTimeout(function(){e(r)},0))};setTimeout(h,10)};e.prototype.gcda=r;var s=function(t,i,r,s){if("number"==typeof i)if(2>t)this.fromInt(1);else{this.fromNumber(t,r),this.testBit(t-1)||this.bitwiseTo(e.ONE.shiftLeft(t-1),ht,this),this.isEven()&&this.dAddOffset(1,0);var n=this,o=function(){n.dAddOffset(2,0),n.bitLength()>t&&n.subTo(e.ONE.shiftLeft(t-1),n),n.isProbablePrime(i)?setTimeout(function(){s()},0):setTimeout(o,0)};setTimeout(o,0)}else{var h=new Array,a=7&t;h.length=(t>>3)+1,i.nextBytes(h),a>0?h[0]&=(1<<a)-1:h[0]=0,this.fromString(h,256)}};e.prototype.fromNumberAsync=s}();var Le="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",qe="=",Ce=Ce||{};Ce.env=Ce.env||{};var He=Ce,je=Object.prototype,ke="[object Function]",Fe=["toString","valueOf"];Ce.env.parseUA=function(t){var e,i=function(t){var e=0;return parseFloat(t.replace(/\./g,function(){return 1==e++?"":"."}))},r=navigator,s={ie:0,opera:0,gecko:0,webkit:0,chrome:0,mobile:null,air:0,ipad:0,iphone:0,ipod:0,ios:null,android:0,webos:0,caja:r&&r.cajaVersion,secure:!1,os:null},n=t||navigator&&navigator.userAgent,o=window&&window.location,h=o&&o.href;return s.secure=h&&0===h.toLowerCase().indexOf("https"),n&&(/windows|win32/i.test(n)?s.os="windows":/macintosh/i.test(n)?s.os="macintosh":/rhino/i.test(n)&&(s.os="rhino"),/KHTML/.test(n)&&(s.webkit=1),e=n.match(/AppleWebKit\/([^\s]*)/),e&&e[1]&&(s.webkit=i(e[1]),/ Mobile\//.test(n)?(s.mobile="Apple",e=n.match(/OS ([^\s]*)/),e&&e[1]&&(e=i(e[1].replace("_","."))),s.ios=e,s.ipad=s.ipod=s.iphone=0,e=n.match(/iPad|iPod|iPhone/),e&&e[0]&&(s[e[0].toLowerCase()]=s.ios)):(e=n.match(/NokiaN[^\/]*|Android \d\.\d|webOS\/\d\.\d/),e&&(s.mobile=e[0]),/webOS/.test(n)&&(s.mobile="WebOS",e=n.match(/webOS\/([^\s]*);/),e&&e[1]&&(s.webos=i(e[1]))),/ Android/.test(n)&&(s.mobile="Android",e=n.match(/Android ([^\s]*);/),e&&e[1]&&(s.android=i(e[1])))),e=n.match(/Chrome\/([^\s]*)/),e&&e[1]?s.chrome=i(e[1]):(e=n.match(/AdobeAIR\/([^\s]*)/),e&&(s.air=e[0]))),s.webkit||(e=n.match(/Opera[\s\/]([^\s]*)/),e&&e[1]?(s.opera=i(e[1]),e=n.match(/Version\/([^\s]*)/),e&&e[1]&&(s.opera=i(e[1])),e=n.match(/Opera Mini[^;]*/),e&&(s.mobile=e[0])):(e=n.match(/MSIE\s([^;]*)/),e&&e[1]?s.ie=i(e[1]):(e=n.match(/Gecko\/([^\s]*)/),e&&(s.gecko=1,e=n.match(/rv:([^\s\)]*)/),e&&e[1]&&(s.gecko=i(e[1]))))))),s},Ce.env.ua=Ce.env.parseUA(),Ce.isFunction=function(t){return"function"==typeof t||je.toString.apply(t)===ke},Ce._IEEnumFix=Ce.env.ua.ie?function(t,e){var i,r,s;for(i=0;i<Fe.length;i+=1)r=Fe[i],s=e[r],He.isFunction(s)&&s!=je[r]&&(t[r]=s)}:function(){},Ce.extend=function(t,e,i){if(!e||!t)throw new Error("extend failed, please check that all dependencies are included.");var r,s=function(){};if(s.prototype=e.prototype,t.prototype=new s,t.prototype.constructor=t,t.superclass=e.prototype,e.prototype.constructor==je.constructor&&(e.prototype.constructor=e),i){for(r in i)He.hasOwnProperty(i,r)&&(t.prototype[r]=i[r]);He._IEEnumFix(t.prototype,i)}},
"undefined"!=typeof KJUR&&KJUR||(KJUR={}),"undefined"!=typeof KJUR.asn1&&KJUR.asn1||(KJUR.asn1={}),KJUR.asn1.ASN1Util=new function(){this.integerToByteHex=function(t){var e=t.toString(16);return e.length%2==1&&(e="0"+e),e},this.bigIntToMinTwosComplementsHex=function(t){var i=t.toString(16);if("-"!=i.substr(0,1))i.length%2==1?i="0"+i:i.match(/^[0-7]/)||(i="00"+i);else{var r=i.substr(1),s=r.length;s%2==1?s+=1:i.match(/^[0-7]/)||(s+=2);for(var n="",o=0;s>o;o++)n+="f";var h=new e(n,16),a=h.xor(t).add(e.ONE);i=a.toString(16).replace(/^-/,"")}return i},this.getPEMStringFromHex=function(t,e){var i=CryptoJS.enc.Hex.parse(t),r=CryptoJS.enc.Base64.stringify(i),s=r.replace(/(.{64})/g,"$1\r\n");return s=s.replace(/\r\n$/,""),"-----BEGIN "+e+"-----\r\n"+s+"\r\n-----END "+e+"-----\r\n"}},KJUR.asn1.ASN1Object=function(){var t="";this.getLengthHexFromValue=function(){if("undefined"==typeof this.hV||null==this.hV)throw"this.hV is null or undefined.";if(this.hV.length%2==1)throw"value hex must be even length: n="+t.length+",v="+this.hV;var e=this.hV.length/2,i=e.toString(16);if(i.length%2==1&&(i="0"+i),128>e)return i;var r=i.length/2;if(r>15)throw"ASN.1 length too long to represent by 8x: n = "+e.toString(16);var s=128+r;return s.toString(16)+i},this.getEncodedHex=function(){return(null==this.hTLV||this.isModified)&&(this.hV=this.getFreshValueHex(),this.hL=this.getLengthHexFromValue(),this.hTLV=this.hT+this.hL+this.hV,this.isModified=!1),this.hTLV},this.getValueHex=function(){return this.getEncodedHex(),this.hV},this.getFreshValueHex=function(){return""}},KJUR.asn1.DERAbstractString=function(t){KJUR.asn1.DERAbstractString.superclass.constructor.call(this);this.getString=function(){return this.s},this.setString=function(t){this.hTLV=null,this.isModified=!0,this.s=t,this.hV=stohex(this.s)},this.setStringHex=function(t){this.hTLV=null,this.isModified=!0,this.s=null,this.hV=t},this.getFreshValueHex=function(){return this.hV},"undefined"!=typeof t&&("undefined"!=typeof t.str?this.setString(t.str):"undefined"!=typeof t.hex&&this.setStringHex(t.hex))},Ce.extend(KJUR.asn1.DERAbstractString,KJUR.asn1.ASN1Object),KJUR.asn1.DERAbstractTime=function(t){KJUR.asn1.DERAbstractTime.superclass.constructor.call(this);this.localDateToUTC=function(t){utc=t.getTime()+6e4*t.getTimezoneOffset();var e=new Date(utc);return e},this.formatDate=function(t,e){var i=this.zeroPadding,r=this.localDateToUTC(t),s=String(r.getFullYear());"utc"==e&&(s=s.substr(2,2));var n=i(String(r.getMonth()+1),2),o=i(String(r.getDate()),2),h=i(String(r.getHours()),2),a=i(String(r.getMinutes()),2),u=i(String(r.getSeconds()),2);return s+n+o+h+a+u+"Z"},this.zeroPadding=function(t,e){return t.length>=e?t:new Array(e-t.length+1).join("0")+t},this.getString=function(){return this.s},this.setString=function(t){this.hTLV=null,this.isModified=!0,this.s=t,this.hV=stohex(this.s)},this.setByDateValue=function(t,e,i,r,s,n){var o=new Date(Date.UTC(t,e-1,i,r,s,n,0));this.setByDate(o)},this.getFreshValueHex=function(){return this.hV}},Ce.extend(KJUR.asn1.DERAbstractTime,KJUR.asn1.ASN1Object),KJUR.asn1.DERAbstractStructured=function(t){KJUR.asn1.DERAbstractString.superclass.constructor.call(this);this.setByASN1ObjectArray=function(t){this.hTLV=null,this.isModified=!0,this.asn1Array=t},this.appendASN1Object=function(t){this.hTLV=null,this.isModified=!0,this.asn1Array.push(t)},this.asn1Array=new Array,"undefined"!=typeof t&&"undefined"!=typeof t.array&&(this.asn1Array=t.array)},Ce.extend(KJUR.asn1.DERAbstractStructured,KJUR.asn1.ASN1Object),KJUR.asn1.DERBoolean=function(){KJUR.asn1.DERBoolean.superclass.constructor.call(this),this.hT="01",this.hTLV="0101ff"},Ce.extend(KJUR.asn1.DERBoolean,KJUR.asn1.ASN1Object),KJUR.asn1.DERInteger=function(t){KJUR.asn1.DERInteger.superclass.constructor.call(this),this.hT="02",this.setByBigInteger=function(t){this.hTLV=null,this.isModified=!0,this.hV=KJUR.asn1.ASN1Util.bigIntToMinTwosComplementsHex(t)},this.setByInteger=function(t){var i=new e(String(t),10);this.setByBigInteger(i)},this.setValueHex=function(t){this.hV=t},this.getFreshValueHex=function(){return this.hV},"undefined"!=typeof t&&("undefined"!=typeof t.bigint?this.setByBigInteger(t.bigint):"undefined"!=typeof t["int"]?this.setByInteger(t["int"]):"undefined"!=typeof t.hex&&this.setValueHex(t.hex))},Ce.extend(KJUR.asn1.DERInteger,KJUR.asn1.ASN1Object),KJUR.asn1.DERBitString=function(t){KJUR.asn1.DERBitString.superclass.constructor.call(this),this.hT="03",this.setHexValueIncludingUnusedBits=function(t){this.hTLV=null,this.isModified=!0,this.hV=t},this.setUnusedBitsAndHexValue=function(t,e){if(0>t||t>7)throw"unused bits shall be from 0 to 7: u = "+t;var i="0"+t;this.hTLV=null,this.isModified=!0,this.hV=i+e},this.setByBinaryString=function(t){t=t.replace(/0+$/,"");var e=8-t.length%8;8==e&&(e=0);for(var i=0;e>=i;i++)t+="0";for(var r="",i=0;i<t.length-1;i+=8){var s=t.substr(i,8),n=parseInt(s,2).toString(16);1==n.length&&(n="0"+n),r+=n}this.hTLV=null,this.isModified=!0,this.hV="0"+e+r},this.setByBooleanArray=function(t){for(var e="",i=0;i<t.length;i++)e+=1==t[i]?"1":"0";this.setByBinaryString(e)},this.newFalseArray=function(t){for(var e=new Array(t),i=0;t>i;i++)e[i]=!1;return e},this.getFreshValueHex=function(){return this.hV},"undefined"!=typeof t&&("undefined"!=typeof t.hex?this.setHexValueIncludingUnusedBits(t.hex):"undefined"!=typeof t.bin?this.setByBinaryString(t.bin):"undefined"!=typeof t.array&&this.setByBooleanArray(t.array))},Ce.extend(KJUR.asn1.DERBitString,KJUR.asn1.ASN1Object),KJUR.asn1.DEROctetString=function(t){KJUR.asn1.DEROctetString.superclass.constructor.call(this,t),this.hT="04"},Ce.extend(KJUR.asn1.DEROctetString,KJUR.asn1.DERAbstractString),KJUR.asn1.DERNull=function(){KJUR.asn1.DERNull.superclass.constructor.call(this),this.hT="05",this.hTLV="0500"},Ce.extend(KJUR.asn1.DERNull,KJUR.asn1.ASN1Object),KJUR.asn1.DERObjectIdentifier=function(t){var i=function(t){var e=t.toString(16);return 1==e.length&&(e="0"+e),e},r=function(t){var r="",s=new e(t,10),n=s.toString(2),o=7-n.length%7;7==o&&(o=0);for(var h="",a=0;o>a;a++)h+="0";n=h+n;for(var a=0;a<n.length-1;a+=7){var u=n.substr(a,7);a!=n.length-7&&(u="1"+u),r+=i(parseInt(u,2))}return r};KJUR.asn1.DERObjectIdentifier.superclass.constructor.call(this),this.hT="06",this.setValueHex=function(t){this.hTLV=null,this.isModified=!0,this.s=null,this.hV=t},this.setValueOidString=function(t){if(!t.match(/^[0-9.]+$/))throw"malformed oid string: "+t;var e="",s=t.split("."),n=40*parseInt(s[0])+parseInt(s[1]);e+=i(n),s.splice(0,2);for(var o=0;o<s.length;o++)e+=r(s[o]);this.hTLV=null,this.isModified=!0,this.s=null,this.hV=e},this.setValueName=function(t){if("undefined"==typeof KJUR.asn1.x509.OID.name2oidList[t])throw"DERObjectIdentifier oidName undefined: "+t;var e=KJUR.asn1.x509.OID.name2oidList[t];this.setValueOidString(e)},this.getFreshValueHex=function(){return this.hV},"undefined"!=typeof t&&("undefined"!=typeof t.oid?this.setValueOidString(t.oid):"undefined"!=typeof t.hex?this.setValueHex(t.hex):"undefined"!=typeof t.name&&this.setValueName(t.name))},Ce.extend(KJUR.asn1.DERObjectIdentifier,KJUR.asn1.ASN1Object),KJUR.asn1.DERUTF8String=function(t){KJUR.asn1.DERUTF8String.superclass.constructor.call(this,t),this.hT="0c"},Ce.extend(KJUR.asn1.DERUTF8String,KJUR.asn1.DERAbstractString),KJUR.asn1.DERNumericString=function(t){KJUR.asn1.DERNumericString.superclass.constructor.call(this,t),this.hT="12"},Ce.extend(KJUR.asn1.DERNumericString,KJUR.asn1.DERAbstractString),KJUR.asn1.DERPrintableString=function(t){KJUR.asn1.DERPrintableString.superclass.constructor.call(this,t),this.hT="13"},Ce.extend(KJUR.asn1.DERPrintableString,KJUR.asn1.DERAbstractString),KJUR.asn1.DERTeletexString=function(t){KJUR.asn1.DERTeletexString.superclass.constructor.call(this,t),this.hT="14"},Ce.extend(KJUR.asn1.DERTeletexString,KJUR.asn1.DERAbstractString),KJUR.asn1.DERIA5String=function(t){KJUR.asn1.DERIA5String.superclass.constructor.call(this,t),this.hT="16"},Ce.extend(KJUR.asn1.DERIA5String,KJUR.asn1.DERAbstractString),KJUR.asn1.DERUTCTime=function(t){KJUR.asn1.DERUTCTime.superclass.constructor.call(this,t),this.hT="17",this.setByDate=function(t){this.hTLV=null,this.isModified=!0,this.date=t,this.s=this.formatDate(this.date,"utc"),this.hV=stohex(this.s)},"undefined"!=typeof t&&("undefined"!=typeof t.str?this.setString(t.str):"undefined"!=typeof t.hex?this.setStringHex(t.hex):"undefined"!=typeof t.date&&this.setByDate(t.date))},Ce.extend(KJUR.asn1.DERUTCTime,KJUR.asn1.DERAbstractTime),KJUR.asn1.DERGeneralizedTime=function(t){KJUR.asn1.DERGeneralizedTime.superclass.constructor.call(this,t),this.hT="18",this.setByDate=function(t){this.hTLV=null,this.isModified=!0,this.date=t,this.s=this.formatDate(this.date,"gen"),this.hV=stohex(this.s)},"undefined"!=typeof t&&("undefined"!=typeof t.str?this.setString(t.str):"undefined"!=typeof t.hex?this.setStringHex(t.hex):"undefined"!=typeof t.date&&this.setByDate(t.date))},Ce.extend(KJUR.asn1.DERGeneralizedTime,KJUR.asn1.DERAbstractTime),KJUR.asn1.DERSequence=function(t){KJUR.asn1.DERSequence.superclass.constructor.call(this,t),this.hT="30",this.getFreshValueHex=function(){for(var t="",e=0;e<this.asn1Array.length;e++){var i=this.asn1Array[e];t+=i.getEncodedHex()}return this.hV=t,this.hV}},Ce.extend(KJUR.asn1.DERSequence,KJUR.asn1.DERAbstractStructured),KJUR.asn1.DERSet=function(t){KJUR.asn1.DERSet.superclass.constructor.call(this,t),this.hT="31",this.getFreshValueHex=function(){for(var t=new Array,e=0;e<this.asn1Array.length;e++){var i=this.asn1Array[e];t.push(i.getEncodedHex())}return t.sort(),this.hV=t.join(""),this.hV}},Ce.extend(KJUR.asn1.DERSet,KJUR.asn1.DERAbstractStructured),KJUR.asn1.DERTaggedObject=function(t){KJUR.asn1.DERTaggedObject.superclass.constructor.call(this),this.hT="a0",this.hV="",this.isExplicit=!0,this.asn1Object=null,this.setASN1Object=function(t,e,i){this.hT=e,this.isExplicit=t,this.asn1Object=i,this.isExplicit?(this.hV=this.asn1Object.getEncodedHex(),this.hTLV=null,this.isModified=!0):(this.hV=null,this.hTLV=i.getEncodedHex(),this.hTLV=this.hTLV.replace(/^../,e),this.isModified=!1)},this.getFreshValueHex=function(){return this.hV},"undefined"!=typeof t&&("undefined"!=typeof t.tag&&(this.hT=t.tag),"undefined"!=typeof t.explicit&&(this.isExplicit=t.explicit),"undefined"!=typeof t.obj&&(this.asn1Object=t.obj,this.setASN1Object(this.isExplicit,this.hT,this.asn1Object)))},Ce.extend(KJUR.asn1.DERTaggedObject,KJUR.asn1.ASN1Object),
function(t){"use strict";var e,i={};i.decode=function(i){var r;if(e===t){var s="0123456789ABCDEF",n=" \f\n\r	脗 \u2028\u2029";for(e=[],r=0;16>r;++r)e[s.charAt(r)]=r;for(s=s.toLowerCase(),r=10;16>r;++r)e[s.charAt(r)]=r;for(r=0;r<n.length;++r)e[n.charAt(r)]=-1}var o=[],h=0,a=0;for(r=0;r<i.length;++r){var u=i.charAt(r);if("="==u)break;if(u=e[u],-1!=u){if(u===t)throw"Illegal character at offset "+r;h|=u,++a>=2?(o[o.length]=h,h=0,a=0):h<<=4}}if(a)throw"Hex encoding incomplete: 4 bits missing";return o},window.Hex=i}(),
function(t){"use strict";var e,i={};i.decode=function(i){var r;if(e===t){var s="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",n="= \f\n\r	脗 \u2028\u2029";for(e=[],r=0;64>r;++r)e[s.charAt(r)]=r;for(r=0;r<n.length;++r)e[n.charAt(r)]=-1}var o=[],h=0,a=0;for(r=0;r<i.length;++r){var u=i.charAt(r);if("="==u)break;if(u=e[u],-1!=u){if(u===t)throw"Illegal character at offset "+r;h|=u,++a>=4?(o[o.length]=h>>16,o[o.length]=h>>8&255,o[o.length]=255&h,h=0,a=0):h<<=6}}switch(a){case 1:throw"Base64 encoding incomplete: at least 2 bits missing";case 2:o[o.length]=h>>10;break;case 3:o[o.length]=h>>16,o[o.length]=h>>8&255}return o},i.re=/-----BEGIN [^-]+-----([A-Za-z0-9+\/=\s]+)-----END [^-]+-----|begin-base64[^\n]+\n([A-Za-z0-9+\/=\s]+)====/,i.unarmor=function(t){var e=i.re.exec(t);if(e)if(e[1])t=e[1];else{if(!e[2])throw"RegExp out of sync";t=e[2]}return i.decode(t)},window.Base64=i}(),
function(t){"use strict";function e(t,i){t instanceof e?(this.enc=t.enc,this.pos=t.pos):(this.enc=t,this.pos=i)}function i(t,e,i,r,s){this.stream=t,this.header=e,this.length=i,this.tag=r,this.sub=s}var r=100,s="芒鈧�",n={tag:function(t,e){var i=document.createElement(t);return i.className=e,i},text:function(t){return document.createTextNode(t)}};e.prototype.get=function(e){if(e===t&&(e=this.pos++),e>=this.enc.length)throw"Requesting byte offset "+e+" on a stream of length "+this.enc.length;return this.enc[e]},e.prototype.hexDigits="0123456789ABCDEF",e.prototype.hexByte=function(t){return this.hexDigits.charAt(t>>4&15)+this.hexDigits.charAt(15&t)},e.prototype.hexDump=function(t,e,i){for(var r="",s=t;e>s;++s)if(r+=this.hexByte(this.get(s)),i!==!0)switch(15&s){case 7:r+="  ";break;case 15:r+="\n";break;default:r+=" "}return r},e.prototype.parseStringISO=function(t,e){for(var i="",r=t;e>r;++r)i+=String.fromCharCode(this.get(r));return i},e.prototype.parseStringUTF=function(t,e){for(var i="",r=t;e>r;){var s=this.get(r++);i+=128>s?String.fromCharCode(s):s>191&&224>s?String.fromCharCode((31&s)<<6|63&this.get(r++)):String.fromCharCode((15&s)<<12|(63&this.get(r++))<<6|63&this.get(r++))}return i},e.prototype.parseStringBMP=function(t,e){for(var i="",r=t;e>r;r+=2){var s=this.get(r),n=this.get(r+1);i+=String.fromCharCode((s<<8)+n)}return i},e.prototype.reTime=/^((?:1[89]|2\d)?\d\d)(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])([01]\d|2[0-3])(?:([0-5]\d)(?:([0-5]\d)(?:[.,](\d{1,3}))?)?)?(Z|[-+](?:[0]\d|1[0-2])([0-5]\d)?)?$/,e.prototype.parseTime=function(t,e){var i=this.parseStringISO(t,e),r=this.reTime.exec(i);return r?(i=r[1]+"-"+r[2]+"-"+r[3]+" "+r[4],r[5]&&(i+=":"+r[5],r[6]&&(i+=":"+r[6],r[7]&&(i+="."+r[7]))),r[8]&&(i+=" UTC","Z"!=r[8]&&(i+=r[8],r[9]&&(i+=":"+r[9]))),i):"Unrecognized time: "+i},e.prototype.parseInteger=function(t,e){var i=e-t;if(i>4){i<<=3;var r=this.get(t);if(0===r)i-=8;else for(;128>r;)r<<=1,--i;return"("+i+" bit)"}for(var s=0,n=t;e>n;++n)s=s<<8|this.get(n);return s},e.prototype.parseBitString=function(t,e){var i=this.get(t),r=(e-t-1<<3)-i,s="("+r+" bit)";if(20>=r){var n=i;s+=" ";for(var o=e-1;o>t;--o){for(var h=this.get(o),a=n;8>a;++a)s+=h>>a&1?"1":"0";n=0}}return s},e.prototype.parseOctetString=function(t,e){var i=e-t,n="("+i+" byte) ";i>r&&(e=t+r);for(var o=t;e>o;++o)n+=this.hexByte(this.get(o));return i>r&&(n+=s),n},e.prototype.parseOID=function(t,e){for(var i="",r=0,s=0,n=t;e>n;++n){var o=this.get(n);if(r=r<<7|127&o,s+=7,!(128&o)){if(""===i){var h=80>r?40>r?0:1:2;i=h+"."+(r-40*h)}else i+="."+(s>=31?"bigint":r);r=s=0}}return i},i.prototype.typeName=function(){if(this.tag===t)return"unknown";var e=this.tag>>6,i=(this.tag>>5&1,31&this.tag);switch(e){case 0:switch(i){case 0:return"EOC";case 1:return"BOOLEAN";case 2:return"INTEGER";case 3:return"BIT_STRING";case 4:return"OCTET_STRING";case 5:return"NULL";case 6:return"OBJECT_IDENTIFIER";case 7:return"ObjectDescriptor";case 8:return"EXTERNAL";case 9:return"REAL";case 10:return"ENUMERATED";case 11:return"EMBEDDED_PDV";case 12:return"UTF8String";case 16:return"SEQUENCE";case 17:return"SET";case 18:return"NumericString";case 19:return"PrintableString";case 20:return"TeletexString";case 21:return"VideotexString";case 22:return"IA5String";case 23:return"UTCTime";case 24:return"GeneralizedTime";case 25:return"GraphicString";case 26:return"VisibleString";case 27:return"GeneralString";case 28:return"UniversalString";case 30:return"BMPString";default:return"Universal_"+i.toString(16)}case 1:return"Application_"+i.toString(16);case 2:return"["+i+"]";case 3:return"Private_"+i.toString(16)}},i.prototype.reSeemsASCII=/^[ -~]+$/,i.prototype.content=function(){if(this.tag===t)return null;var e=this.tag>>6,i=31&this.tag,n=this.posContent(),o=Math.abs(this.length);if(0!==e){if(null!==this.sub)return"("+this.sub.length+" elem)";var h=this.stream.parseStringISO(n,n+Math.min(o,r));return this.reSeemsASCII.test(h)?h.substring(0,2*r)+(h.length>2*r?s:""):this.stream.parseOctetString(n,n+o)}switch(i){case 1:return 0===this.stream.get(n)?"false":"true";case 2:return this.stream.parseInteger(n,n+o);case 3:return this.sub?"("+this.sub.length+" elem)":this.stream.parseBitString(n,n+o);case 4:return this.sub?"("+this.sub.length+" elem)":this.stream.parseOctetString(n,n+o);case 6:return this.stream.parseOID(n,n+o);case 16:case 17:return"("+this.sub.length+" elem)";case 12:return this.stream.parseStringUTF(n,n+o);case 18:case 19:case 20:case 21:case 22:case 26:return this.stream.parseStringISO(n,n+o);case 30:return this.stream.parseStringBMP(n,n+o);case 23:case 24:return this.stream.parseTime(n,n+o)}return null},i.prototype.toString=function(){return this.typeName()+"@"+this.stream.pos+"[header:"+this.header+",length:"+this.length+",sub:"+(null===this.sub?"null":this.sub.length)+"]"},i.prototype.print=function(e){if(e===t&&(e=""),document.writeln(e+this),null!==this.sub){e+="  ";for(var i=0,r=this.sub.length;r>i;++i)this.sub[i].print(e)}},i.prototype.toPrettyString=function(e){e===t&&(e="");var i=e+this.typeName()+" @"+this.stream.pos;if(this.length>=0&&(i+="+"),i+=this.length,32&this.tag?i+=" (constructed)":3!=this.tag&&4!=this.tag||null===this.sub||(i+=" (encapsulates)"),i+="\n",null!==this.sub){e+="  ";for(var r=0,s=this.sub.length;s>r;++r)i+=this.sub[r].toPrettyString(e)}return i},i.prototype.toDOM=function(){var t=n.tag("div","node");t.asn1=this;var e=n.tag("div","head"),i=this.typeName().replace(/_/g," ");e.innerHTML=i;var r=this.content();if(null!==r){r=String(r).replace(/</g,"&lt;");var s=n.tag("span","preview");s.appendChild(n.text(r)),e.appendChild(s)}t.appendChild(e),this.node=t,this.head=e;var o=n.tag("div","value");if(i="Offset: "+this.stream.pos+"<br/>",i+="Length: "+this.header+"+",i+=this.length>=0?this.length:-this.length+" (undefined)",32&this.tag?i+="<br/>(constructed)":3!=this.tag&&4!=this.tag||null===this.sub||(i+="<br/>(encapsulates)"),null!==r&&(i+="<br/>Value:<br/><b>"+r+"</b>","object"==typeof oids&&6==this.tag)){var h=oids[r];h&&(h.d&&(i+="<br/>"+h.d),h.c&&(i+="<br/>"+h.c),h.w&&(i+="<br/>(warning!)"))}o.innerHTML=i,t.appendChild(o);var a=n.tag("div","sub");if(null!==this.sub)for(var u=0,c=this.sub.length;c>u;++u)a.appendChild(this.sub[u].toDOM());return t.appendChild(a),e.onclick=function(){t.className="node collapsed"==t.className?"node":"node collapsed"},t},i.prototype.posStart=function(){return this.stream.pos},i.prototype.posContent=function(){return this.stream.pos+this.header},i.prototype.posEnd=function(){return this.stream.pos+this.header+Math.abs(this.length)},i.prototype.fakeHover=function(t){this.node.className+=" hover",t&&(this.head.className+=" hover")},i.prototype.fakeOut=function(t){var e=/ ?hover/;this.node.className=this.node.className.replace(e,""),t&&(this.head.className=this.head.className.replace(e,""))},i.prototype.toHexDOM_sub=function(t,e,i,r,s){if(!(r>=s)){var o=n.tag("span",e);o.appendChild(n.text(i.hexDump(r,s))),t.appendChild(o)}},i.prototype.toHexDOM=function(e){var i=n.tag("span","hex");if(e===t&&(e=i),this.head.hexNode=i,this.head.onmouseover=function(){this.hexNode.className="hexCurrent"},this.head.onmouseout=function(){this.hexNode.className="hex"},i.asn1=this,i.onmouseover=function(){var t=!e.selected;t&&(e.selected=this.asn1,this.className="hexCurrent"),this.asn1.fakeHover(t)},i.onmouseout=function(){var t=e.selected==this.asn1;this.asn1.fakeOut(t),t&&(e.selected=null,this.className="hex")},this.toHexDOM_sub(i,"tag",this.stream,this.posStart(),this.posStart()+1),this.toHexDOM_sub(i,this.length>=0?"dlen":"ulen",this.stream,this.posStart()+1,this.posContent()),null===this.sub)i.appendChild(n.text(this.stream.hexDump(this.posContent(),this.posEnd())));else if(this.sub.length>0){var r=this.sub[0],s=this.sub[this.sub.length-1];this.toHexDOM_sub(i,"intro",this.stream,this.posContent(),r.posStart());for(var o=0,h=this.sub.length;h>o;++o)i.appendChild(this.sub[o].toHexDOM(e));this.toHexDOM_sub(i,"outro",this.stream,s.posEnd(),this.posEnd())}return i},i.prototype.toHexString=function(t){return this.stream.hexDump(this.posStart(),this.posEnd(),!0)},i.decodeLength=function(t){var e=t.get(),i=127&e;if(i==e)return i;if(i>3)throw"Length over 24 bits not supported at position "+(t.pos-1);if(0===i)return-1;e=0;for(var r=0;i>r;++r)e=e<<8|t.get();return e},i.hasContent=function(t,r,s){if(32&t)return!0;if(3>t||t>4)return!1;var n=new e(s);3==t&&n.get();var o=n.get();if(o>>6&1)return!1;try{var h=i.decodeLength(n);return n.pos-s.pos+h==r}catch(a){return!1}},i.decode=function(t){t instanceof e||(t=new e(t,0));var r=new e(t),s=t.get(),n=i.decodeLength(t),o=t.pos-r.pos,h=null;if(i.hasContent(s,n,t)){var a=t.pos;if(3==s&&t.get(),h=[],n>=0){for(var u=a+n;t.pos<u;)h[h.length]=i.decode(t);if(t.pos!=u)throw"Content size is not correct for container starting at offset "+a}else try{for(;;){var c=i.decode(t);if(0===c.tag)break;h[h.length]=c}n=a-t.pos}catch(f){throw"Exception while decoding undefined length content: "+f}}else t.pos+=n;return new i(r,o,n,s,h)},i.test=function(){for(var t=[{value:[39],expected:39},{value:[129,201],expected:201},{value:[131,254,220,186],expected:16702650}],r=0,s=t.length;s>r;++r){var n=new e(t[r].value,0),o=i.decodeLength(n);o!=t[r].expected&&document.write("In test["+r+"] expected "+t[r].expected+" got "+o+"\n")}},window.ASN1=i}(),ASN1.prototype.getHexStringValue=function(){var t=this.toHexString(),e=2*this.header,i=2*this.length;return t.substr(e,i)},ue.prototype.parseKey=function(t){try{var e=0,i=0,r=/^\s*(?:[0-9A-Fa-f][0-9A-Fa-f]\s*)+$/,s=r.test(t)?Hex.decode(t):Base64.unarmor(t),n=ASN1.decode(s);if(3===n.sub.length&&(n=n.sub[2].sub[0]),9===n.sub.length){e=n.sub[1].getHexStringValue(),this.n=he(e,16),i=n.sub[2].getHexStringValue(),this.e=parseInt(i,16);var o=n.sub[3].getHexStringValue();this.d=he(o,16);var h=n.sub[4].getHexStringValue();this.p=he(h,16);var a=n.sub[5].getHexStringValue();this.q=he(a,16);var u=n.sub[6].getHexStringValue();this.dmp1=he(u,16);var c=n.sub[7].getHexStringValue();this.dmq1=he(c,16);var f=n.sub[8].getHexStringValue();this.coeff=he(f,16)}else{if(2!==n.sub.length)return!1;var p=n.sub[1],l=p.sub[0];e=l.sub[0].getHexStringValue(),this.n=he(e,16),i=l.sub[1].getHexStringValue(),this.e=parseInt(i,16)}return!0}catch(d){return!1}},ue.prototype.getPrivateBaseKey=function(){var t={array:[new KJUR.asn1.DERInteger({"int":0}),new KJUR.asn1.DERInteger({bigint:this.n}),new KJUR.asn1.DERInteger({"int":this.e}),new KJUR.asn1.DERInteger({bigint:this.d}),new KJUR.asn1.DERInteger({bigint:this.p}),new KJUR.asn1.DERInteger({bigint:this.q}),new KJUR.asn1.DERInteger({bigint:this.dmp1}),new KJUR.asn1.DERInteger({bigint:this.dmq1}),new KJUR.asn1.DERInteger({bigint:this.coeff})]},e=new KJUR.asn1.DERSequence(t);return e.getEncodedHex()},ue.prototype.getPrivateBaseKeyB64=function(){return be(this.getPrivateBaseKey())},ue.prototype.getPublicBaseKey=function(){var t={array:[new KJUR.asn1.DERObjectIdentifier({oid:"1.2.840.113549.1.1.1"}),new KJUR.asn1.DERNull]},e=new KJUR.asn1.DERSequence(t);t={array:[new KJUR.asn1.DERInteger({bigint:this.n}),new KJUR.asn1.DERInteger({"int":this.e})]};var i=new KJUR.asn1.DERSequence(t);t={hex:"00"+i.getEncodedHex()};var r=new KJUR.asn1.DERBitString(t);t={array:[e,r]};var s=new KJUR.asn1.DERSequence(t);return s.getEncodedHex()},ue.prototype.getPublicBaseKeyB64=function(){return be(this.getPublicBaseKey())},ue.prototype.wordwrap=function(t,e){if(e=e||64,!t)return t;var i="(.{1,"+e+"})( +|$\n?)|(.{1,"+e+"})";return t.match(RegExp(i,"g")).join("\n")},ue.prototype.getPrivateKey=function(){var t="-----BEGIN RSA PRIVATE KEY-----\n";return t+=this.wordwrap(this.getPrivateBaseKeyB64())+"\n",t+="-----END RSA PRIVATE KEY-----"},ue.prototype.getPublicKey=function(){var t="-----BEGIN PUBLIC KEY-----\n";return t+=this.wordwrap(this.getPublicBaseKeyB64())+"\n",t+="-----END PUBLIC KEY-----"},ue.prototype.hasPublicKeyProperty=function(t){return t=t||{},t.hasOwnProperty("n")&&t.hasOwnProperty("e")},ue.prototype.hasPrivateKeyProperty=function(t){return t=t||{},t.hasOwnProperty("n")&&t.hasOwnProperty("e")&&t.hasOwnProperty("d")&&t.hasOwnProperty("p")&&t.hasOwnProperty("q")&&t.hasOwnProperty("dmp1")&&t.hasOwnProperty("dmq1")&&t.hasOwnProperty("coeff")},ue.prototype.parsePropertiesFrom=function(t){this.n=t.n,this.e=t.e,t.hasOwnProperty("d")&&(this.d=t.d,this.p=t.p,this.q=t.q,this.dmp1=t.dmp1,this.dmq1=t.dmq1,this.coeff=t.coeff)};var _e=function(t){ue.call(this),t&&("string"==typeof t?this.parseKey(t):(this.hasPrivateKeyProperty(t)||this.hasPublicKeyProperty(t))&&this.parsePropertiesFrom(t))};_e.prototype=new ue,_e.prototype.constructor=_e;var ze=function(t){t=t||{},this.default_key_size=parseInt(t.default_key_size)||1024,this.default_public_exponent=t.default_public_exponent||"010001",this.log=t.log||!1,this.key=null};ze.prototype.setKey=function(t){this.log&&this.key&&console.warn("A key was already set, overriding existing."),this.key=new _e(t)},ze.prototype.setPrivateKey=function(t){this.setKey(t)},ze.prototype.setPublicKey=function(t){this.setKey(t)},ze.prototype.decrypt=function(t){try{return this.getKey().decrypt(Te(t))}catch(e){return!1}},ze.prototype.encrypt=function(t){try{return be(this.getKey().encrypt(t))}catch(e){return!1}},ze.prototype.getKey=function(t){if(!this.key){if(this.key=new _e,t&&"[object Function]"==={}.toString.call(t))return void this.key.generateAsync(this.default_key_size,this.default_public_exponent,t);this.key.generate(this.default_key_size,this.default_public_exponent)}return this.key},ze.prototype.getPrivateKey=function(){return this.getKey().getPrivateKey()},ze.prototype.getPrivateKeyB64=function(){return this.getKey().getPrivateBaseKeyB64()},ze.prototype.getPublicKey=function(){return this.getKey().getPublicKey()},ze.prototype.getPublicKeyB64=function(){return this.getKey().getPublicBaseKeyB64()},ze.version="",t.JSEncrypt=ze});

/*加米*/
function encryptHead(s) {
	var key = "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAi3ZtAm0iiSSm8/mY6FUc0iG1nC6MuN7pVwi9r5iw+oMwriAwBlbkmxNSDR1+EhNkz1gREsm9kzhOiKxKG5jk/QUe9lGN5ihH57sfG7HzbPeQkJt0AITEHbzl7Epqbmc379rydZ9Vl4aOGJvtmWqNPdmNKcqStJPsUE//IFLvJWEcJCHKvpO2pLRvUYwXkjXGZZ73FFZdeJ6AUtiF/MDCtLJLSgmkSlnrQXbdYiOzpNum+yDQc9FKfWU3O5EAzS5uzzSMUeECM5dTdCerT1NMVYu7Qelwz9QAB7s5NLs2FhcAB26P5tTuow8I7K/ccum3ulhYoyjkxC9b8z5qI6z2RwIDAQAB";
	var jsencrypt = new JSEncrypt();
	jsencrypt.setPublicKey(key);
	var encryptStr = jsencrypt.encrypt(s);
	return encryptStr;
}

/*返回统一认证渠道代码*/
function getAuthChannelId() {
	return "12034";
}

/*返回secret*/
function getSecret() {
	return "CM_201606";
}

function getSecret2() {
	return "CM_201709";
}

/*返回版本号*/
function getVersion() {
	return "1.0";
}

/*返回渠道代码*/
function getChannelId() {
	return "0001";
}

function getChannelId2() {
	return "0711";
}

/*返回数字签名*/
function getDigest(curtime,secret) {
	var strmd5 = $.md5(curtime + secret);
	var strbase64 = $.base64.encode(strmd5);
	return strbase64;
}

/*格式化数字*/
function formarNumber(num,n) {
	var rv = null;	
	var rv = "" + num;
	var length = rv.length;
	var i;
	if (length <= n) {
		for (i=0;i<n-length;i++) {
			rv = '0' + rv;
		}
	}
	else {
		rv = rv.substring(length - n,length);
	}	
	return rv;
}

/*根据当前时间，返回会话ID*/
function getConversationId(curtime) {
	var rv;
	
	var dateObj = new Date();
	dateObj.setTime(curtime);
	
	var fullYear = formarNumber(dateObj.getFullYear(),4);
	var month = formarNumber(dateObj.getMonth()+1,2);
	var date = formarNumber(dateObj.getDate(),2);
	var hours = formarNumber(dateObj.getHours(),2);
	var minutes = formarNumber(dateObj.getMinutes(),2);
	var seconds = formarNumber(dateObj.getSeconds(),2);
	var milliseconds = formarNumber(dateObj.getMilliseconds(),3);

	/*根据当前时间毫秒数、url以及用户特定信息进行md5运算，产生随机数*/
	var strSeed = curtime + "," + window.location.href + "," + navigator.appName + "," + navigator.appVersion + "," + navigator.userAgent;
	var rnd = formarNumber(parseInt($.md5(strSeed).substring(25,32),16),6);
	rv = fullYear + month + date + hours + minutes + seconds + milliseconds + rnd;
	return rv;
}

/*生成流水号*/
function randomString() {    
　　len =  32;    
　　var $chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';    
　　var maxPos = $chars.length;    
　　var pwd = '';    
　　for (i = 0; i < 32; i++) { 
　　　　pwd += $chars.charAt(Math.floor(Math.random() * (maxPos+1)));    
　　}    
　　return pwd;    
}

function checkProSel(getpro,getcity){
  var getproid = '';
  var getproabbr = '';
  for(var i=0;i<provincesJson.length;i++){
    if(getpro.indexOf(provincesJson[i].name)>=0){
      getproid = provincesJson[i].code;
      getproabbr = provincesJson[i].abbr;
      break;
    }
  }
	for(var i=0;i<citiesJson.length;i++){
		if(getproid == citiesJson[i].prov_id && getcity.indexOf(citiesJson[i].city_name)>=0){
      //跳转
      var dw_head_prov_abbr = getproabbr;
      var dw_head_prov_id = getproid;
      var dw_head_city_id = citiesJson[i].city_id; 
      var dw_gothishref = 'http://www.10086.cn/aboutus/'+dw_head_prov_abbr+'/';
      headjump(dw_gothishref,dw_head_prov_abbr,dw_head_prov_id,dw_head_city_id);
			break;
		}
	}
}

function getMHeadPosition(){
 //由于浏览器和IOS10以上只支持https，所以通过IP获取定位
 var localcity = new BMapGL.LocalCity();
  localcity.get(function(rs){
    if(!!rs && !!rs.center){
      var this_lng = rs.center.lng;
      var this_lat = rs.center.lat;
      var thisllpoint = new BMapGL.Point(this_lng,this_lat);
      var myGeo = new BMapGL.Geocoder(); 
      myGeo.getLocation(thisllpoint,function(rs){
        var thiscomp = rs.addressComponents;
        var thisprovince = thiscomp.province;
        var thiscity = thiscomp.city;
        checkProSel(thisprovince,thiscity);
      });
    }   
  });
}
