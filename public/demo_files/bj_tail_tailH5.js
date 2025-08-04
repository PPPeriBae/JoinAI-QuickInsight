//判断移动端页脚是基于新的还是旧的写法分别引用CSS
function checkFootYdStatus(){
  var ifisnewfootstyle = false;
  var thisfootpath = location.pathname.replace(/\/+/g,"/");
  var newfootpatharr = ['/aboutus/news/','/aboutus/xxgk/','/aboutus/hezuo/','/aboutus/csr/','/aboutus/culture/','/cishan/'];
  for(var i=0;i<newfootpatharr.length;i++){
    if(thisfootpath.indexOf(newfootpatharr[i])>=0){
      ifisnewfootstyle = true;
      break;
    }
  }
  return ifisnewfootstyle;
}

var link=document.createElement("link");
link.setAttribute("rel", "stylesheet");
link.setAttribute("type", "text/css");
link.setAttribute("id", "cssTail");
if(location.pathname.toLowerCase().indexOf("/index/bj") == 0 || location.pathname.toLowerCase().indexOf("/index/bj") == 1 || location.pathname.toLowerCase().indexOf("//bj_head/") == 0 || location.pathname.toLowerCase().indexOf("//bj_head/") == 1 || location.pathname.toLowerCase().indexOf("/bj_head/") == 0 || location.pathname.toLowerCase().indexOf("/bj_head/") == 1){
  link.setAttribute("href", "/bj_tail/css/foot_index.css");
}
else{
  if(!!checkFootYdStatus()){
    link.setAttribute("href", "/bj_tail/css/foot.css");
  }
  else{
    link.setAttribute("href", "/bj_tail/css/foot_pass.css");
  }
}
var heads = document.getElementsByTagName("head");
if(heads.length){
  heads[0].appendChild(link);
} else{
  document.documentElement.appendChild(link);
}

//可信网站标识使用
function KNET_change(eleId){ 
	var str= document.getElementById(eleId).href; 
	var str1 =str.substring(0,(str.length-6)); 
	str1+=KNET_RndNum(6); 
	document.getElementById(eleId).href=str1; 
} 
function KNET_RndNum(k){ 
	var rnd=""; 
	for (var i=0;i < k;i++) 
	rnd+=Math.floor(Math.random()*10); 
	return rnd; 
} 

//是否移动端访问
function isPhone_tail(){
	if (navigator.userAgent.match(/(phone|pad|pod|iPhone|iPod|ios|Android|Mobile|BlackBerry|IEMobile|MQQBrowser|JUC|Fennec|wOSBrowser|BrowserNG|WebOS|Symbian|Windows Phone)/i)) {
		return true;
	}
	return false;
} 
//判断是否为IPAD
function is_iPad_tail(){ 
	var ua = navigator.userAgent.toLowerCase(); 
	if(ua.match(/iPad/i)=="ipad") { 
	   return true; 
	} else { 
	   return false; 
	} 
} 

//根据cookie返回归属省市,如果cookie中不存在归属省市,则返回000|000.
function getProvCityFoot() {
  var rv = "100|100";
  var strCookie = document.cookie;
  var arrCookie = strCookie.split("; ");
  for (var i = 0; i < arrCookie.length; i++) {
      var arr = arrCookie[i].split("=");
      if (2 <= arr.length && "CmLocation" == arr[0]) {
          rv = arr[1];
          break;
      }
  }
  return rv;
}

$(document).ready(function() {
  var R1_L0_P0_headtail = ["bj/5045633_11577_21633.json"];
var R2_L0_P0_headtail = ["bj/5045633_11585_21641.json"];

  $.ajaxSettings.async=false;
  //页脚
  //插码使用
  var CmLocation = getProvCityFoot();
  var CmLocationArr = CmLocation.split('|');
  var CmProvince = CmLocationArr[0];
  var CmCity = CmLocationArr[1];
  
  var tailNavsData = null;
  var tailLinksData = null;
  $.getJSON("/bj_tail/"+R1_L0_P0_headtail[0], function(data) {
    tailNavsData = !!data && !!data.cData && !!data.cData.content ? data.cData.content : '';
  });
  $.getJSON("/bj_tail/"+R2_L0_P0_headtail[0], function(data) {
    tailLinksData = !!data && !!data.cData && !!data.cData.content ? data.cData.content : '';
  });
  
  //读取cookie中的省份编码
	var strCookie = document.cookie;
	var arrCookie = strCookie.split("; ");
	var provCode;
	for (var i = 0; i < arrCookie.length; i++) {
		var arr = arrCookie[i].split("=");
		if ("CmLocation" == arr[0]) {
		  var strpc = arr[1];
		  var arrstrpc = strpc.split("|");
		  provCode = arrstrpc[0];
		  break;
		}
	}
	  
  var footerObj = $('#bj_tail');
  
  //导航栏区域
  var footerBmHtml = '';
  footerBmHtml += '<div class="footer_bm" id="footerNavArea">';
  footerBmHtml += '<div class="footer_bm_content">';
  if(!!tailNavsData){
    //第一部分
    if(!!tailNavsData.helpListArr1 && tailNavsData.helpListArr1.length>0){
      var tailHelpList1 = tailNavsData.helpListArr1;
      if(!!tailHelpList1 && tailHelpList1.length>0){
        for(var i=0;i<(tailHelpList1.length>2 ? 2 : tailHelpList1.length);i++){
          footerBmHtml += '<div class="bm_list">';
          footerBmHtml += '<h3>'+(!!tailHelpList1[i].firstNavN ? tailHelpList1[i].firstNavN : '')+'</h3>';
          var navBmSecNavList = !!tailHelpList1[i].secNav ? tailHelpList1[i].secNav : '';
          if(!!navBmSecNavList && navBmSecNavList.length>0){
            for(var j=0;j<navBmSecNavList.length;j++){
              var navBmSecNav = navBmSecNavList[j];
              var navBmSecHotImg = !!navBmSecNav.secNavHot ? navBmSecNav.secNavHot : '';
              var navBmSecHotflag = !!navBmSecNav.isOpen ? true : false;
              if(!!navBmSecNav.sso_sourceid_secNavUrl && (navBmSecNav.sso_sourceid_secNavUrl.length>0) && !!navBmSecNav.sso_param_secNavUrl && (navBmSecNav.sso_param_secNavUrl.length>0) && !!navBmSecNav.sso_mobile_auth_secNavUrl && (navBmSecNav.sso_mobile_auth_secNavUrl.length>0) && navBmSecNav.sso_mobile_auth_secNavUrl[0] == '0'){
                footerBmHtml += '<a href="javascript:;" ssohref="'+(!!navBmSecNav.secNavUrl ? navBmSecNav.secNavUrl : 'javascript:;')+'" sourceid="'+navBmSecNav.sso_sourceid_secNavUrl+'" tokenname="'+navBmSecNav.sso_param_secNavUrl+'" target="_blank">'+(!!navBmSecNav.secNavName ? navBmSecNav.secNavName : '')+(!!navBmSecHotflag && !!navBmSecHotImg ? navBmSecHotImg : '')+'</a>';
              }
              else{
                footerBmHtml += '<a href="'+(!!navBmSecNav.secNavUrl ? navBmSecNav.secNavUrl : 'javascript:;')+'" target="_blank">'+(!!navBmSecNav.secNavName ? navBmSecNav.secNavName : '')+(!!navBmSecHotflag && !!navBmSecHotImg ? navBmSecHotImg : '')+'</a>';
              }
            }
          }
          footerBmHtml += '</div>';
        }
      }
    }
    //第二部分
    if(!!tailNavsData.helpListArr2 && tailNavsData.helpListArr2.length>0){
      var tailHelpList2 = tailNavsData.helpListArr2;
      if(!!tailHelpList2 && tailHelpList2.length>0){
        for(var i=0;i<tailHelpList2.length;i++){
          footerBmHtml += '<div class="bm_list">';
          footerBmHtml += '<h3>'+(!!tailHelpList2[i].firstNavN ? tailHelpList2[i].firstNavN : '')+'</h3>';
          var navBmSecNavList = !!tailHelpList2[i].secNav ? tailHelpList2[i].secNav : '';
          if(!!navBmSecNavList && navBmSecNavList.length>0){
            for(var j=0;j<navBmSecNavList.length;j++){
              var navBmSecNav = navBmSecNavList[j];
              var navBmSecHotImg = !!navBmSecNav.secNavHot ? navBmSecNav.secNavHot : '';
              var navBmSecHotflag = !!navBmSecNav.isOpen ? true : false;
              if(!!navBmSecNav.sso_sourceid_secNavUrl && (navBmSecNav.sso_sourceid_secNavUrl.length>0) && !!navBmSecNav.sso_param_secNavUrl && (navBmSecNav.sso_param_secNavUrl.length>0) && !!navBmSecNav.sso_mobile_auth_secNavUrl && (navBmSecNav.sso_mobile_auth_secNavUrl.length>0) && navBmSecNav.sso_mobile_auth_secNavUrl[0] == '0'){
                footerBmHtml += '<a href="javascript:;" ssohref="'+(!!navBmSecNav.secNavUrl ? navBmSecNav.secNavUrl : 'javascript:;')+'" sourceid="'+navBmSecNav.sso_sourceid_secNavUrl+'" tokenname="'+navBmSecNav.sso_param_secNavUrl+'" target="_blank">'+(!!navBmSecNav.secNavName ? navBmSecNav.secNavName : '')+(!!navBmSecHotflag && !!navBmSecHotImg ? navBmSecHotImg : '')+'</a>';
              }
              else{
                footerBmHtml += '<a href="'+(!!navBmSecNav.secNavUrl ? navBmSecNav.secNavUrl : 'javascript:;')+'" target="_blank">'+(!!navBmSecNav.secNavName ? navBmSecNav.secNavName : '')+(!!navBmSecHotflag && !!navBmSecHotImg ? navBmSecHotImg : '')+'</a>';
              }
            }
          }
          footerBmHtml += '</div>';
        }
      }
    }
    //第三部分
    if(!!tailNavsData.helpListArr1 && tailNavsData.helpListArr1.length>0){
      var tailHelpList1 = tailNavsData.helpListArr1;
      if(!!tailHelpList1 && tailHelpList1.length>2){
        for(var i=2;i<tailHelpList1.length;i++){
          footerBmHtml += '<div class="bm_list">';
          footerBmHtml += '<h3>'+(!!tailHelpList1[i].firstNavN ? tailHelpList1[i].firstNavN : '')+'</h3>';
          var navBmSecNavList = !!tailHelpList1[i].secNav ? tailHelpList1[i].secNav : '';
          if(!!navBmSecNavList && navBmSecNavList.length>0){
            for(var j=0;j<navBmSecNavList.length;j++){
              var navBmSecNav = navBmSecNavList[j];
              var navBmSecHotImg = !!navBmSecNav.secNavHot ? navBmSecNav.secNavHot : '';
              var navBmSecHotflag = !!navBmSecNav.isOpen ? true : false;
              if(!!navBmSecNav.sso_sourceid_secNavUrl && (navBmSecNav.sso_sourceid_secNavUrl.length>0) && !!navBmSecNav.sso_param_secNavUrl && (navBmSecNav.sso_param_secNavUrl.length>0) && !!navBmSecNav.sso_mobile_auth_secNavUrl && (navBmSecNav.sso_mobile_auth_secNavUrl.length>0) && navBmSecNav.sso_mobile_auth_secNavUrl[0] == '0'){
                footerBmHtml += '<a href="javascript:;" ssohref="'+(!!navBmSecNav.secNavUrl ? navBmSecNav.secNavUrl : 'javascript:;')+'" sourceid="'+navBmSecNav.sso_sourceid_secNavUrl+'" tokenname="'+navBmSecNav.sso_param_secNavUrl+'" target="_blank">'+(!!navBmSecNav.secNavName ? navBmSecNav.secNavName : '')+(!!navBmSecHotflag && !!navBmSecHotImg ? navBmSecHotImg : '')+'</a>';
              }
              else{
                footerBmHtml += '<a href="'+(!!navBmSecNav.secNavUrl ? navBmSecNav.secNavUrl : 'javascript:;')+'" target="_blank">'+(!!navBmSecNav.secNavName ? navBmSecNav.secNavName : '')+(!!navBmSecHotflag && !!navBmSecHotImg ? navBmSecHotImg : '')+'</a>';
              }
            }
          }
          footerBmHtml += '</div>';
        }
      }
    }
  }
  footerBmHtml += '</div>';
  footerBmHtml += '</div>';
	
  footerObj.append(footerBmHtml);
  
  //底部导航
  $('#footerNavArea .footer_bm_content .bm_list').each(function(x){
    var bmnum = x+1;
    $('#footerNavArea .footer_bm_content .bm_list:eq('+x+') a').each(function(y){
      $(this).click(function(){
        if(typeof(_tag)!="undefined"){
          _tag.dcsMultiTrack('dcsuri','/nopv.gif','WT.event','INDEX_FOOT_FZXQ_'+bmnum+'_'+(y+1)+'_'+CmLocation,'WT.prov',CmProvince,'WT.city',CmCity);
        }
      });
    });
  });
  
  //底部导航
  var footerBottomHtml = '';
  var footerCopyRight = '<span>Copyright©1999-2025&nbsp;&nbsp;中国移动&nbsp;&nbsp;版权所有&nbsp;&nbsp;&nbsp;&nbsp;</span>';
  footerBottomHtml += '<div class="tailClass_new">';
  footerBottomHtml += '<section class="footcon_new">';
  footerBottomHtml += '<div class="footcon_txt">';
  if(tailLinksData && tailLinksData.arrInfor && tailLinksData.arrInfor.length>0){
    var tailLinks = tailLinksData.arrInfor;
    var tailLinksLength = tailLinks.length;
    for(var i=0;i<tailLinksLength;i++){
      if ("bj"=="gx" && tailLinks[i].footname == "网站地图") {
			  continue;
			}
			if ("bj"=="sd" && tailLinks[i].footname == "网站地图") {
			  continue;
			}
			if ("bj"=="nm" && tailLinks[i].footname == "网站地图") {
			  continue;
			}
      var tailLinkHref = !!tailLinks[i].actionUrl ? tailLinks[i].actionUrl : '';
      var tailLinkTitle = !!tailLinks[i].title ? tailLinks[i].title : '';
      var iftarget = '';
      if(tailLinks[i].footname == '中国移动研究院' || tailLinks[i].footname == '中国移动设计院' || tailLinks[i].footname == '中国移动香港公司') {
				iftarget=' target="_blank"';
			}
			else{
        var pd_domainLinks = '';
        if(!!tailLinkHref){
          if(tailLinkHref.toLowerCase().indexOf('http://') > -1 || tailLinkHref.toLowerCase().indexOf('https://') > -1){
            pd_domainLinks = tailLinkHref.split('/');
            if(pd_domainLinks[2].indexOf('www.10086.cn')<0){
              iftarget=' target="_blank"';
            }
          }
          else{
            pd_domainLinks = tailLinkHref.split('/');
            if(pd_domainLinks[0].indexOf('www.10086.cn')<0){
              iftarget=' target="_blank"';
            }
          }
        }
			}
      //添加插码
			var footCode = "";
			var itemName = 	tailLinkTitle;
			if (itemName.replace(/<[^>]+>/g,"") == "新闻中心") {
				footCode = "INDEX_FOOT_NEWS";
			} else if (itemName.replace(/<[^>]+>/g,"") == "诚聘英才") {
				footCode = "INDEX_FOOT_JOB";
			} else if (itemName.replace(/<[^>]+>/g,"") == "采购信息") {
				footCode = "INDEX_FOOT_B2B";
			} else if (itemName.replace(/<[^>]+>/g,"") == "企业合作") {
				footCode = "INDEX_FOOT_HEZUO";
			} else if (itemName.replace(/<[^>]+>/g,"") == "站点导航") {
				footCode = "INDEX_FOOT_NAVIGATION";
			} else if (itemName.replace(/<[^>]+>/g,"") == "中移信息技术公司") {
				footCode = "INDEX_FOOT_IT";
			} else if (itemName.replace(/<[^>]+>/g,"") == "中国移动研究院") {
				footCode = "INDEX_FOOT_LABS";
			} else if (itemName.replace(/<[^>]+>/g,"") == "中国移动设计院") {
				footCode = "INDEX_FOOT_CMDI";
			} else if (itemName.replace(/<[^>]+>/g,"") == "网站地图") {
				footCode = "INDEX_FOOT_MAP_" + provCode + "";
			} else if (itemName.replace(/<[^>]+>/g,"") == "中国移动香港公司") {
				footCode = "INDEX_FOOT_HK";
			} else if(itemName.replace(/<[^>]+>/g,"") == "政企客户分公司"){
				footCode = "INDEX_FOOT_ZHENGQI";
			} else if(itemName.replace(/<[^>]+>/g,"") == "数字家庭合作联盟"){
				footCode = "INDEX_FOOT_CMDHA";
			} else if(itemName.replace(/<[^>]+>/g,"") == "友情链接"){
				footCode = "INDEX_FOOT_LINKS";
			} else if(itemName.replace(/<[^>]+>/g,"") == "扫黄打非举报"){
				footCode = "INDEX_FOOT_SHDF";
			} else if(itemName.replace(/<[^>]+>/g,"") == "打击传销"){
				footCode = "INDEX_FOOT_DJCX";
			} else if(itemName.replace(/<[^>]+>/g,"") == "房租减免"){
				footCode = "INDEX_FOOT_QDSFZJM";
			} else if(itemName.replace(/<[^>]+>/g,"") == "联系我们"){
				footCode = "INDEX_FOOT_CONTACT";
			} else if(itemName.replace(/<[^>]+>/g,"") == "梧桐鸿鹄"){
				footCode = "INDEX_FOOT_WTHH";
			} else if(itemName.replace(/<[^>]+>/g,"") == "能力开放商店" || itemName.replace(/<[^>]+>/g,"") == "智慧中台生态平台"){
				footCode = "INDEX_FOOT_OPEN";
			}
      var tailonclickhtml = !!footCode ? ' onclick="javascript:if(typeof(_tag)!=\'undefined\'){_tag.dcsMultiTrack(\'dcsuri\',\'/nopv.gif\',\'WT.event\',\''+footCode+'\');}"' : '';
      if(!!tailLinks[i].sso_sourceid_actionUrl && (tailLinks[i].sso_sourceid_actionUrl.length>0) && !!tailLinks[i].sso_param_actionUrl && (tailLinks[i].sso_param_actionUrl.length>0) && !!tailLinks[i].sso_mobile_auth_actionUrl && (tailLinks[i].sso_mobile_auth_actionUrl.length>0) && tailLinks[i].sso_mobile_auth_actionUrl[0] == '0'){
        footerBottomHtml += '<a href="javascript:;" ssohref="'+(!!tailLinkHref ? tailLinkHref : 'javascript:;')+'" sourceid="'+tailLinks[i].sso_sourceid_actionUrl+'" tokenname="'+tailLinks[i].sso_param_actionUrl+'"'+iftarget+tailonclickhtml+'>'+tailLinkTitle+'</a>';
      }
      else{
        footerBottomHtml += '<a href="'+(!!tailLinkHref ? tailLinkHref : 'javascript:;')+'"'+iftarget+tailonclickhtml+'>'+tailLinkTitle+'</a>';
      }
      footerBottomHtml += i != tailLinksLength-1 ? '<span>&nbsp;|&nbsp;</span>' : '';
    }
    
  }
  footerBottomHtml += '</div>';
  footerBottomHtml += '<div class="footcon_txt">';
  footerBottomHtml += '<span>&nbsp;</span>';
  footerBottomHtml += '<span>掌上营业厅：</span>';
  footerBottomHtml += '<a href="https://wap.10086.cn" onclick="javascript:if(typeof(_tag)!=\'undefined\'){_tag.dcsMultiTrack(\'dcsuri\',\'/nopv.gif\',\'WT.event\',\'INDEX_FOOT_WAP\');}">wap.10086.cn</a>';
  footerBottomHtml += '<span>&nbsp;</span>';
  footerBottomHtml += '<span>语音自助服务：10086  短信营业厅：10086&nbsp;</span>';
  footerBottomHtml += '<a href="https://www.10086.cn/support/service/channel/entity/" onclick="javascript:if(typeof(_tag)!=\'undefined\'){_tag.dcsMultiTrack(\'dcsuri\',\'/nopv.gif\',\'WT.event\',\'INDEX_FOOT_SELF_SERVICE\');}">自助终端</a>';
  footerBottomHtml += '<span>&nbsp;</span>';
  footerBottomHtml += '<a href="https://www.10086.cn/support/service/channel/entity/" onclick="javascript:if(typeof(_tag)!=\'undefined\'){_tag.dcsMultiTrack(\'dcsuri\',\'/nopv.gif\',\'WT.event\',\'INDEX_FOOT_YYT\');}">营业厅</a>';
  footerBottomHtml += '<span>&nbsp;</span>';
  footerBottomHtml += '<a href="https://www.10086.cn/cmccclient/" onclick="javascript:if(typeof(_tag)!=\'undefined\'){_tag.dcsMultiTrack(\'dcsuri\',\'/nopv.gif\',\'WT.event\',\'INDEX_FOOT_APP\');}">中国移动客户端下载</a>';
  footerBottomHtml += '</div>';
  footerBottomHtml += '<div class="footcon_txt">';
  footerBottomHtml += footerCopyRight;
  footerBottomHtml += '<span>本网站支持IPv6访问</span>';
  footerBottomHtml += '</div>';
  footerBottomHtml += '<div class="footcon_txt">';
  footerBottomHtml += '<span>中华人民共和国增值电信业务经营许可证&nbsp;&nbsp;经营许可证编号：A2.B1.B2-20100001</span>';
  footerBottomHtml += '</div>';
  footerBottomHtml += '<div class="footer_pic">';
  if(!!ifhome_tail()){
    //只有首页展示无障碍
    footerBottomHtml += '<img src="/bj_tail/images/wza.png" class="footwza">';
  }
  footerBottomHtml += '<a id="urlknet" href="https://ss.knet.cn/verifyseal.dll?sn=e130905110100423008ilb000000&pa=500267" tabindex="-1" onclick="javascript:if(typeof(_tag)!=\'undefined\'){_tag.dcsMultiTrack(\'dcsuri\',\'/nopv.gif\',\'WT.event\',\'INDEX_FOOT_KNET\');}" target="_blank"><img src="/bj_tail/images/knetSealLogo.png" name="KNET_seal" onclick="javascript:KNET_change(\'urlknet\');" class="footcx"></a>';
  footerBottomHtml += '<div class="gov"><a href="https://beian.miit.gov.cn/" onclick="javascript:if(typeof(_tag)!=\'undefined\'){_tag.dcsMultiTrack(\'dcsuri\',\'/nopv.gif\',\'WT.event\',\'INDEX_FOOT_ICP\');}">京ICP备05002571号</a></div>';
  footerBottomHtml += '</div>';
  footerBottomHtml += '</section>';
  footerBottomHtml += '</div>';
  
  footerObj.append(footerBottomHtml);
  
  if(!!isPhone_tail() && !ifhome_tail()){
    var mfooterBtHtml = '';
    mfooterBtHtml += '<div class="footer_m">';
    mfooterBtHtml += '<span>京ICP备05002571号&nbsp;&nbsp;<a href="https://www.10086.cn/zzxx/" onclick="javascript:if(typeof(_tag)!=\'undefined\'){_tag.dcsMultiTrack(\'dcsuri\',\'/nopv.gif\',\'WT.event\',\'INDEX_FOOT_ZZXX\');}if(typeof(gdp)!=\'undefined\'){gdp(\'track\',\'clk\', {\'WT_et\':\'clk\',\'WT_event\':\'P00000045592\',\'WT_envName\':\'证照信息\'});}">证照信息</a></span>';
    mfooterBtHtml += footerCopyRight;
    mfooterBtHtml += '<span>本网站支持IPv6访问</span>';
    mfooterBtHtml += '</div>';
    footerObj.append(mfooterBtHtml);
    
    $(".footer_m a").click(function(e){
      e.preventDefault();
      var nextUrl = $(this).attr("href");
      setTimeout(function(){
        openNewWebview(nextUrl);
      },500)
    })
  }
  
  function openNewWebview(url){
    if(isClient()){
      if(url.indexOf("http") == -1){
        url = location.protocol + "//" + location.host + url
      }
      leadeon.newWebview({
        debug:false,
        bizCode: '',
        url: url,
        success: function(res) {},
        error: function(res) {}
      })
    }else{
      window.location.href = url;
    }
  }
  
  function isClient(){
    var ua = navigator.userAgent.toLowerCase();
    if(ua.indexOf("leadeon")>-1){
      return true;
    }
    return false;
  }
  
  //判断是否为首页
  function ifhome_tail(){
    var ishometail = false;
    if(location.pathname.toLowerCase().indexOf("/index/bj") == 0 || location.pathname.toLowerCase().indexOf("/index/bj") == 1 || location.pathname.toLowerCase().indexOf("//bj_head/") == 0 || location.pathname.toLowerCase().indexOf("//bj_head/") == 1 || location.pathname.toLowerCase().indexOf("/bj_head/") == 0 || location.pathname.toLowerCase().indexOf("/bj_head/") == 1){
      ishometail = true;
    }
    return ishometail;
  }
});
