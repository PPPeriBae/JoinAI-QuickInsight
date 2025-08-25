$(function(){
var provincesNewsJson = [
	{"code":100,"name":"北京","abbr":"bj"},
	{"code":551,"name":"安徽","abbr":"ah"},
	{"code":230,"name":"重庆","abbr":"cq"},
	{"code":591,"name":"福建","abbr":"fj"},
	{"code":200,"name":"广东","abbr":"gd"},
	{"code":771,"name":"广西","abbr":"gx"},
	{"code":931,"name":"甘肃","abbr":"gs"},
	{"code":851,"name":"贵州","abbr":"gz"},
	{"code":311,"name":"河北","abbr":"he"},
	{"code":371,"name":"河南","abbr":"ha"},
	{"code":898,"name":"海南","abbr":"hi"},
	{"code":270,"name":"湖北","abbr":"hb"},
	{"code":731,"name":"湖南","abbr":"hn"},
	{"code":451,"name":"黑龙江","abbr":"hl"},
	{"code":431,"name":"吉林","abbr":"jl"},
	{"code":250,"name":"江苏","abbr":"js"},
	{"code":791,"name":"江西","abbr":"jx"},
	{"code":240,"name":"辽宁","abbr":"ln"},
	{"code":471,"name":"内蒙古","abbr":"nm"},
	{"code":951,"name":"宁夏","abbr":"nx"},
	{"code":971,"name":"青海","abbr":"qh"},
	{"code":210,"name":"上海","abbr":"sh"},
	{"code":280,"name":"四川","abbr":"sc"},
	{"code":531,"name":"山东","abbr":"sd"},
	{"code":351,"name":"山西","abbr":"sx"},
	{"code":290,"name":"陕西","abbr":"sn"},
	{"code":220,"name":"天津","abbr":"tj"},
	{"code":991,"name":"新疆","abbr":"xj"},
	{"code":891,"name":"西藏","abbr":"xz"},
	{"code":871,"name":"云南","abbr":"yn"},
	{"code":571,"name":"浙江","abbr":"zj"}
	];
  
/*判断是否是移动设备*/
var judgeMTNews = (function (){
	if ((navigator.userAgent.match(/(phone|pad|pod|iPhone|iPod|ios|iPad|Android|Mobile|BlackBerry|IEMobile|MQQBrowser|JUC|Fennec|wOSBrowser|BrowserNG|WebOS|Symbian|Windows Phone)/i))) {
		return true;
	}
	else {
		return false;
	}
}());

//移动端公告链接处理
if(!!judgeMTNews){
  if(!!$('.announcement_lunbo') && !!$('.announcement_lunbo ul') && !!$('.announcement_lunbo ul li') && $('.announcement_lunbo ul li').length>0){
    $('.announcement_lunbo ul li a').each(function(){
      if(!!$(this).attr('ydssohref') && !!$(this).attr('ydsourceid') && !!$(this).attr('ydtokenname')){
        $(this).attr('ssohref',$(this).attr('ydssohref')).attr('sourceid',$(this).attr('ydsourceid')).attr('tokenname',$(this).attr('ydtokenname'));
      }
      else{
        $(this).attr('href',$(this).attr('ydhref'));
      }
    });
  }
}

//推荐字数处理
if(!!$('.tj_lunbo') && !!$('.tj_lunbo .bd') && !!$('.tj_lunbo .bd ul') && !!$('.tj_lunbo .bd ul li') && $('.tj_lunbo .bd ul li').length>0){
  if(window.ActiveXObject || "ActiveXObject" in window){
    $('.tj_lunbo .bd ul li h2').each(function(){
      var thistjtitle = $(this).html();
      $(this).attr('title',thistjtitle).html(subStringCon(thistjtitle,110));
    });
    $('.tj_lunbo .bd ul li p').each(function(){
      var thistjtext = $(this).html();
      $(this).attr('title',thistjtext).html(subStringCon(thistjtext,500));
    });
  }
}

//公告轮播
if(!!$('.announcement_lunbo') && !!$('.announcement_lunbo ul') && !!$('.announcement_lunbo ul li') && $('.announcement_lunbo ul li').length>1){
  $(".announcement_lunbo").slide({titCell:".hd ul",mainCell:".bd ul",autoPage:true,effect:"topLoop",autoPlay:true,delayTime:400});
}
//主广告轮播
if(!!$('.ad_lunbo') && !!$('.ad_lunbo .bd') && !!$('.ad_lunbo .bd ul') && !!$('.ad_lunbo .bd ul li') && $('.ad_lunbo .bd ul li').length>1){
  $(".ad_lunbo").slide({mainCell:".bd ul",effect:"leftLoop",autoPlay:true,delayTime:400});
  $('.ad_lunbo .prev').show();
  $('.ad_lunbo .next').show();
}
//推荐轮播
if(!!$('.tj_lunbo') && !!$('.tj_lunbo .bd') && !!$('.tj_lunbo .bd ul') && !!$('.tj_lunbo .bd ul li') && $('.tj_lunbo .bd ul li').length>1){
  $(".tj_lunbo").slide({mainCell:".bd ul",effect:"leftLoop",autoPlay:true,delayTime:800});
  $('.tj_lunbo .prev').show();
  $('.tj_lunbo .next').show();
}

//公司要闻
$.getJSON('/aboutus/news/groupnews/5018449_5585_11769.json?nowtime=' + new Date().getTime(),function(result){
  if(!!result && !!result.cData && !!result.cData.list && result.cData.list.length > 0){
    var gsnewsHtml = '';
    var gsNewsList = result.cData.list;
    var gsNewsLength = gsNewsList.length > 5 ? 5 : gsNewsList.length;
    for(var i=0;i<gsNewsLength;i++){
      var gsnews_title = !!gsNewsList[i].mainTitle ? htmlHmDecode(gsNewsList[i].mainTitle) : '';
      var gsnews_link = !!gsNewsList[i].jump_link ? gsNewsList[i].jump_link : (!!gsNewsList[i].detail_href ? gsNewsList[i].detail_href : 'javascript:;');
      var gsnews_time = !!gsNewsList[i].publishTime ? gsNewsList[i].publishTime : '';
      var gsnews_orderid = !!gsNewsList[i]._orderId ? gsNewsList[i]._orderId : '';
      gsnewsHtml += '<li><a href="'+gsnews_link+'" orderid="'+gsnews_orderid+'" target="_blank"><span class="newslist-title">'+gsnews_title+'</span><span class="newslist-time">'+gsnews_time+'</span></a></li>';
    }
    $('#companyNewsArea .news_con ul').html(gsnewsHtml);
  }
});

//集团公告
$.getJSON('/aboutus/news/announced/5018465_5593_11777.json?nowtime=' + new Date().getTime(),function(result){
  if(!!result && !!result.cData && !!result.cData.list && result.cData.list.length > 0){
    var jtAnnounceHtml = '';
    var jtAnnounceList = result.cData.list;
    var jtAnnounceLength = jtAnnounceList.length > 5 ? 5 : jtAnnounceList.length;
    for(var i=0;i<jtAnnounceLength;i++){
      var jtgg_title = !!jtAnnounceList[i].mainTitle ? htmlHmDecode(jtAnnounceList[i].mainTitle) : '';
      var jtgg_link = !!jtAnnounceList[i].jump_link ? jtAnnounceList[i].jump_link : (!!jtAnnounceList[i].detail_href ? jtAnnounceList[i].detail_href : 'javascript:;');
      var jtgg_time = !!jtAnnounceList[i].publishTime ? jtAnnounceList[i].publishTime : '';
      var jtgg_orderid = !!jtAnnounceList[i]._orderId ? jtAnnounceList[i]._orderId : '';
      jtAnnounceHtml += '<li><a href="'+jtgg_link+'" orderid="'+jtgg_orderid+'" target="_blank"><span class="newslist-title">'+jtgg_title+'</span><span class="newslist-time">'+jtgg_time+'</span></a></li>';
    }
    $('#groupAnnonceArea .news_con ul').html(jtAnnounceHtml);
  }
});

//国资动态
$.getJSON('/aboutus/news/sasac/5018481_5601_11785.json?nowtime=' + new Date().getTime(),function(result){
  if(!!result && !!result.cData && !!result.cData.list && result.cData.list.length > 0){
    var gzTrendsHtml = '';
    var gzTrendsList = result.cData.list;
    var gzTrendsLength = gzTrendsList.length > 5 ? 5 : gzTrendsList.length;
    for(var i=0;i<gzTrendsLength;i++){
      var gzdt_title = !!gzTrendsList[i].mainTitle ? htmlHmDecode(gzTrendsList[i].mainTitle) : '';
      var gzdt_link = !!gzTrendsList[i].jump_link ? gzTrendsList[i].jump_link : (!!gzTrendsList[i].detail_href ? gzTrendsList[i].detail_href : 'javascript:;');
      var gzdt_time = !!gzTrendsList[i].publishTime ? gzTrendsList[i].publishTime : '';
      var gzdt_orderid = !!gzTrendsList[i]._orderId ? gzTrendsList[i]._orderId : '';
      gzTrendsHtml += '<li><a href="'+gzdt_link+'" orderid="'+gzdt_orderid+'" target="_blank"><span class="newslist-title">'+gzdt_title+'</span><span class="newslist-time">'+gzdt_time+'</span></a></li>';
    }
    $('#assetTrendsArea .news_con ul').html(gzTrendsHtml);
  }
});

//省公司新闻公告
var news_strpc = getNewsProvCity();
var news_pro_id = news_strpc.split("|")[0];
var news_city_id = news_strpc.split("|")[1];
var news_pro_abbr = getNewsProvince(news_pro_id);
$.getJSON('/aboutus/news/pannounce/'+news_pro_abbr+'/'+news_city_id+'/5004505_873_2361.json?nowtime='+new Date().getTime(),function(result){
  if(!!result && !!result.cData && !!result.cData.list && result.cData.list.length > 0){
    var sgsNewssHtml = '';
    var sgsNewsList = result.cData.list;
    var sgsNewsLength = sgsNewsList.length > 5 ? 5 : sgsNewsList.length;
    for(var i=0;i<sgsNewsLength;i++){
      var sgsnews_title = !!sgsNewsList[i].noticeTitle ? htmlHmDecode(sgsNewsList[i].noticeTitle) : '';
      var sgsnews_link = !!sgsNewsList[i].jump_link ? sgsNewsList[i].jump_link : (!!sgsNewsList[i].detail_href ? sgsNewsList[i].detail_href : 'javascript:;');
      var sgsnews_time = !!sgsNewsList[i].publishTime ? sgsNewsList[i].publishTime : '';
      var sgsnews_orderid = !!sgsNewsList[i]._orderId ? sgsNewsList[i]._orderId : '';
      sgsNewssHtml += '<li><a href="'+sgsnews_link+'" orderid="'+sgsnews_orderid+'" target="_blank"><span class="newslist-title">'+sgsnews_title+'</span><span class="newslist-time">'+sgsnews_time+'</span></a></li>';
    }
    $('#provinceNewsArea .news_con ul').html(sgsNewssHtml);
  }
});

//根据cookie返回归属省市,如果cookie中不存在归属省市,则返回000|000.
function getNewsProvCity() {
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

function getNewsProvince(code){
  var rv = 'bj';
  for(var i=0;i<provincesNewsJson.length;i++){
    if(provincesNewsJson[i].code == code){
      rv = provincesNewsJson[i].abbr;
      break;
    }
  }
  return rv;
}

function subStringCon(str, len){ 
  var regexp = /[^\x00-\xff]/g;// 正在表达式匹配中文  
  // 当字符串字节长度小于指定的字节长度时  
  if (str.replace(regexp, "aa").length <= len) {  
    return str;  
  }  
  // 假设指定长度内都是中文  
  var m = Math.floor(len/2);   
  for (var i = m, j = str.length; i < j; i++) {  
    // 当截取字符串字节长度满足指定的字节长度  
    if (str.substring(0, i).replace(regexp, "aa").length >= len) {  
      return str.substring(0, i)+'...';  
    }  
  }  
  return str;  
} 

function htmlHmDecode(s){
  return $('<div/>').html(s).text();
}
})