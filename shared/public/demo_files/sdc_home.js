/**
 * Created by udbac on 2019/05/06.
 */
function v2o(v) {
    var o = {};
    v.forEach(function(i) {
        o[i] = true;
    });
    return o;
}
;var parseDomain = function(str) {
    if (!str)
        return '';
    if (str.indexOf('://') != -1)
        str = str.substr(str.indexOf('://') + 3);
    var topLevel = ['com', 'net', 'org', 'gov', 'edu', 'mil', 'biz', 'name', 'info', 'mobi', 'pro', 'travel', 'museum', 'int', 'areo', 'post', 'rec'];
    var domains = str.split('.');
    if (domains.length <= 1)
        return str;
    if (!isNaN(domains[domains.length - 1]))
        return str;
    var i = 0;
    while (i < topLevel.length && topLevel[i] != domains[domains.length - 1])
        i++;
    if (i != topLevel.length)
        return domains[domains.length - 2] + '.' + domains[domains.length - 1];
    else {
        i = 0;
        while (i < topLevel.length && topLevel[i] != domains[domains.length - 2])
            i++;
        if (i == topLevel.length)
            return domains[domains.length - 2] + '.' + domains[domains.length - 1];
        else
            return domains[domains.length - 3] + '.' + domains[domains.length - 2] + '.' + domains[domains.length - 1];
    }

};
var thisUrl = window.location.hostname;
var thisdcsid = undefined;
configWT = {
    mobileFlag: true,
    fpc: parseDomain(thisUrl),
    domain: "sdc2.10086.cn",
    dcsid: "dcs8ibknb10000w0yfuqi8apd_2l4g",
    sdc_server: [function(arg, dcs) {
        var dcsid = "dcs8ibknb10000w0yfuqi8apd_2l4g";
        var domain = "sdc2.10086.cn"
          , branch = "jituan";
        var mobile;
        mobile = mobileToFlag(arg["mobile"]);
        arg["mobile"] = mobile;
        arg["branch"] = branch || arg["branch"];
        return [domain, dcsid, arg, dcs];
    }
    ],
    cooltag: [function() {
        return undefined
    }
    , function() {
        return undefined
    }
    , ],
};
function getDcsid() {return thisdcsid}
if (typeof jQuery == 'undefined') {
    !function(e, t) {
        "use strict";
        "object" == typeof module && "object" == typeof module.exports ? module.exports = e.document ? t(e, !0) : function(e) {
            if (!e.document)
                throw new Error("jQuery requires a window with a document");
            return t(e)
        }
        : t(e)
    }("undefined" != typeof window ? window : this, function(ie, e) {
        "use strict";
        var oe = []
          , r = Object.getPrototypeOf
          , ae = oe.slice
          , g = oe.flat ? function(e) {
            return oe.flat.call(e)
        }
        : function(e) {
            return oe.concat.apply([], e)
        }
          , s = oe.push
          , se = oe.indexOf
          , n = {}
          , i = n.toString
          , ue = n.hasOwnProperty
          , o = ue.toString
          , a = o.call(Object)
          , le = {}
          , v = function(e) {
            return "function" == typeof e && "number" != typeof e.nodeType && "function" != typeof e.item
        }
          , y = function(e) {
            return null != e && e === e.window
        }
          , C = ie.document
          , u = {
            type: !0,
            src: !0,
            nonce: !0,
            noModule: !0
        };
        function m(e, t, n) {
            var r, i, o = (n = n || C).createElement("script");
            if (o.text = e,
            t)
                for (r in u)
                    (i = t[r] || t.getAttribute && t.getAttribute(r)) && o.setAttribute(r, i);
            n.head.appendChild(o).parentNode.removeChild(o)
        }
        function x(e) {
            return null == e ? e + "" : "object" == typeof e || "function" == typeof e ? n[i.call(e)] || "object" : typeof e
        }
        var t = "3.7.1"
          , l = /HTML$/i
          , ce = function(e, t) {
            return new ce.fn.init(e,t)
        };
        function c(e) {
            var t = !!e && "length"in e && e.length
              , n = x(e);
            return !v(e) && !y(e) && ("array" === n || 0 === t || "number" == typeof t && 0 < t && t - 1 in e)
        }
        function fe(e, t) {
            return e.nodeName && e.nodeName.toLowerCase() === t.toLowerCase()
        }
        ce.fn = ce.prototype = {
            jquery: t,
            constructor: ce,
            length: 0,
            toArray: function() {
                return ae.call(this)
            },
            get: function(e) {
                return null == e ? ae.call(this) : e < 0 ? this[e + this.length] : this[e]
            },
            pushStack: function(e) {
                var t = ce.merge(this.constructor(), e);
                return t.prevObject = this,
                t
            },
            each: function(e) {
                return ce.each(this, e)
            },
            map: function(n) {
                return this.pushStack(ce.map(this, function(e, t) {
                    return n.call(e, t, e)
                }))
            },
            slice: function() {
                return this.pushStack(ae.apply(this, arguments))
            },
            first: function() {
                return this.eq(0)
            },
            last: function() {
                return this.eq(-1)
            },
            even: function() {
                return this.pushStack(ce.grep(this, function(e, t) {
                    return (t + 1) % 2
                }))
            },
            odd: function() {
                return this.pushStack(ce.grep(this, function(e, t) {
                    return t % 2
                }))
            },
            eq: function(e) {
                var t = this.length
                  , n = +e + (e < 0 ? t : 0);
                return this.pushStack(0 <= n && n < t ? [this[n]] : [])
            },
            end: function() {
                return this.prevObject || this.constructor()
            },
            push: s,
            sort: oe.sort,
            splice: oe.splice
        },
        ce.extend = ce.fn.extend = function() {
            var e, t, n, r, i, o, a = arguments[0] || {}, s = 1, u = arguments.length, l = !1;
            for ("boolean" == typeof a && (l = a,
            a = arguments[s] || {},
            s++),
            "object" == typeof a || v(a) || (a = {}),
            s === u && (a = this,
            s--); s < u; s++)
                if (null != (e = arguments[s]))
                    for (t in e)
                        r = e[t],
                        "__proto__" !== t && a !== r && (l && r && (ce.isPlainObject(r) || (i = Array.isArray(r))) ? (n = a[t],
                        o = i && !Array.isArray(n) ? [] : i || ce.isPlainObject(n) ? n : {},
                        i = !1,
                        a[t] = ce.extend(l, o, r)) : void 0 !== r && (a[t] = r));
            return a
        }
        ,
        ce.extend({
            expando: "jQuery" + (t + Math.random()).replace(/\D/g, ""),
            isReady: !0,
            error: function(e) {
                throw new Error(e)
            },
            noop: function() {},
            isPlainObject: function(e) {
                var t, n;
                return !(!e || "[object Object]" !== i.call(e)) && (!(t = r(e)) || "function" == typeof (n = ue.call(t, "constructor") && t.constructor) && o.call(n) === a)
            },
            isEmptyObject: function(e) {
                var t;
                for (t in e)
                    return !1;
                return !0
            },
            globalEval: function(e, t, n) {
                m(e, {
                    nonce: t && t.nonce
                }, n)
            },
            each: function(e, t) {
                var n, r = 0;
                if (c(e)) {
                    for (n = e.length; r < n; r++)
                        if (!1 === t.call(e[r], r, e[r]))
                            break
                } else
                    for (r in e)
                        if (!1 === t.call(e[r], r, e[r]))
                            break;
                return e
            },
            text: function(e) {
                var t, n = "", r = 0, i = e.nodeType;
                if (!i)
                    while (t = e[r++])
                        n += ce.text(t);
                return 1 === i || 11 === i ? e.textContent : 9 === i ? e.documentElement.textContent : 3 === i || 4 === i ? e.nodeValue : n
            },
            makeArray: function(e, t) {
                var n = t || [];
                return null != e && (c(Object(e)) ? ce.merge(n, "string" == typeof e ? [e] : e) : s.call(n, e)),
                n
            },
            inArray: function(e, t, n) {
                return null == t ? -1 : se.call(t, e, n)
            },
            isXMLDoc: function(e) {
                var t = e && e.namespaceURI
                  , n = e && (e.ownerDocument || e).documentElement;
                return !l.test(t || n && n.nodeName || "HTML")
            },
            merge: function(e, t) {
                for (var n = +t.length, r = 0, i = e.length; r < n; r++)
                    e[i++] = t[r];
                return e.length = i,
                e
            },
            grep: function(e, t, n) {
                for (var r = [], i = 0, o = e.length, a = !n; i < o; i++)
                    !t(e[i], i) !== a && r.push(e[i]);
                return r
            },
            map: function(e, t, n) {
                var r, i, o = 0, a = [];
                if (c(e))
                    for (r = e.length; o < r; o++)
                        null != (i = t(e[o], o, n)) && a.push(i);
                else
                    for (o in e)
                        null != (i = t(e[o], o, n)) && a.push(i);
                return g(a)
            },
            guid: 1,
            support: le
        }),
        "function" == typeof Symbol && (ce.fn[Symbol.iterator] = oe[Symbol.iterator]),
        ce.each("Boolean Number String Function Array Date RegExp Object Error Symbol".split(" "), function(e, t) {
            n["[object " + t + "]"] = t.toLowerCase()
        });
        var pe = oe.pop
          , de = oe.sort
          , he = oe.splice
          , ge = "[\\x20\\t\\r\\n\\f]"
          , ve = new RegExp("^" + ge + "+|((?:^|[^\\\\])(?:\\\\.)*)" + ge + "+$","g");
        ce.contains = function(e, t) {
            var n = t && t.parentNode;
            return e === n || !(!n || 1 !== n.nodeType || !(e.contains ? e.contains(n) : e.compareDocumentPosition && 16 & e.compareDocumentPosition(n)))
        }
        ;
        var f = /([\0-\x1f\x7f]|^-?\d)|^-$|[^\x80-\uFFFF\w-]/g;
        function p(e, t) {
            return t ? "\0" === e ? "\ufffd" : e.slice(0, -1) + "\\" + e.charCodeAt(e.length - 1).toString(16) + " " : "\\" + e
        }
        ce.escapeSelector = function(e) {
            return (e + "").replace(f, p)
        }
        ;
        var ye = C
          , me = s;
        !function() {
            var e, b, w, o, a, T, r, C, d, i, k = me, S = ce.expando, E = 0, n = 0, s = W(), c = W(), u = W(), h = W(), l = function(e, t) {
                return e === t && (a = !0),
                0
            }, f = "checked|selected|async|autofocus|autoplay|controls|defer|disabled|hidden|ismap|loop|multiple|open|readonly|required|scoped", t = "(?:\\\\[\\da-fA-F]{1,6}" + ge + "?|\\\\[^\\r\\n\\f]|[\\w-]|[^\0-\\x7f])+", p = "\\[" + ge + "*(" + t + ")(?:" + ge + "*([*^$|!~]?=)" + ge + "*(?:'((?:\\\\.|[^\\\\'])*)'|\"((?:\\\\.|[^\\\\\"])*)\"|(" + t + "))|)" + ge + "*\\]", g = ":(" + t + ")(?:\\((('((?:\\\\.|[^\\\\'])*)'|\"((?:\\\\.|[^\\\\\"])*)\")|((?:\\\\.|[^\\\\()[\\]]|" + p + ")*)|.*)\\)|)", v = new RegExp(ge + "+","g"), y = new RegExp("^" + ge + "*," + ge + "*"), m = new RegExp("^" + ge + "*([>+~]|" + ge + ")" + ge + "*"), x = new RegExp(ge + "|>"), j = new RegExp(g), A = new RegExp("^" + t + "$"), D = {
                ID: new RegExp("^#(" + t + ")"),
                CLASS: new RegExp("^\\.(" + t + ")"),
                TAG: new RegExp("^(" + t + "|[*])"),
                ATTR: new RegExp("^" + p),
                PSEUDO: new RegExp("^" + g),
                CHILD: new RegExp("^:(only|first|last|nth|nth-last)-(child|of-type)(?:\\(" + ge + "*(even|odd|(([+-]|)(\\d*)n|)" + ge + "*(?:([+-]|)" + ge + "*(\\d+)|))" + ge + "*\\)|)","i"),
                bool: new RegExp("^(?:" + f + ")$","i"),
                needsContext: new RegExp("^" + ge + "*[>+~]|:(even|odd|eq|gt|lt|nth|first|last)(?:\\(" + ge + "*((?:-\\d)?\\d*)" + ge + "*\\)|)(?=[^-]|$)","i")
            }, N = /^(?:input|select|textarea|button)$/i, q = /^h\d$/i, L = /^(?:#([\w-]+)|(\w+)|\.([\w-]+))$/, H = /[+~]/, O = new RegExp("\\\\[\\da-fA-F]{1,6}" + ge + "?|\\\\([^\\r\\n\\f])","g"), P = function(e, t) {
                var n = "0x" + e.slice(1) - 65536;
                return t || (n < 0 ? String.fromCharCode(n + 65536) : String.fromCharCode(n >> 10 | 55296, 1023 & n | 56320))
            }, M = function() {
                V()
            }, R = J(function(e) {
                return !0 === e.disabled && fe(e, "fieldset")
            }, {
                dir: "parentNode",
                next: "legend"
            });
            try {
                k.apply(oe = ae.call(ye.childNodes), ye.childNodes),
                oe[ye.childNodes.length].nodeType
            } catch (e) {
                k = {
                    apply: function(e, t) {
                        me.apply(e, ae.call(t))
                    },
                    call: function(e) {
                        me.apply(e, ae.call(arguments, 1))
                    }
                }
            }
            function I(t, e, n, r) {
                var i, o, a, s, u, l, c, f = e && e.ownerDocument, p = e ? e.nodeType : 9;
                if (n = n || [],
                "string" != typeof t || !t || 1 !== p && 9 !== p && 11 !== p)
                    return n;
                if (!r && (V(e),
                e = e || T,
                C)) {
                    if (11 !== p && (u = L.exec(t)))
                        if (i = u[1]) {
                            if (9 === p) {
                                if (!(a = e.getElementById(i)))
                                    return n;
                                if (a.id === i)
                                    return k.call(n, a),
                                    n
                            } else if (f && (a = f.getElementById(i)) && I.contains(e, a) && a.id === i)
                                return k.call(n, a),
                                n
                        } else {
                            if (u[2])
                                return k.apply(n, e.getElementsByTagName(t)),
                                n;
                            if ((i = u[3]) && e.getElementsByClassName)
                                return k.apply(n, e.getElementsByClassName(i)),
                                n
                        }
                    if (!(h[t + " "] || d && d.test(t))) {
                        if (c = t,
                        f = e,
                        1 === p && (x.test(t) || m.test(t))) {
                            (f = H.test(t) && U(e.parentNode) || e) == e && le.scope || ((s = e.getAttribute("id")) ? s = ce.escapeSelector(s) : e.setAttribute("id", s = S)),
                            o = (l = Y(t)).length;
                            while (o--)
                                l[o] = (s ? "#" + s : ":scope") + " " + Q(l[o]);
                            c = l.join(",")
                        }
                        try {
                            return k.apply(n, f.querySelectorAll(c)),
                            n
                        } catch (e) {
                            h(t, !0)
                        } finally {
                            s === S && e.removeAttribute("id")
                        }
                    }
                }
                return re(t.replace(ve, "$1"), e, n, r)
            }
            function W() {
                var r = [];
                return function e(t, n) {
                    return r.push(t + " ") > b.cacheLength && delete e[r.shift()],
                    e[t + " "] = n
                }
            }
            function F(e) {
                return e[S] = !0,
                e
            }
            function $(e) {
                var t = T.createElement("fieldset");
                try {
                    return !!e(t)
                } catch (e) {
                    return !1
                } finally {
                    t.parentNode && t.parentNode.removeChild(t),
                    t = null
                }
            }
            function B(t) {
                return function(e) {
                    return fe(e, "input") && e.type === t
                }
            }
            function _(t) {
                return function(e) {
                    return (fe(e, "input") || fe(e, "button")) && e.type === t
                }
            }
            function z(t) {
                return function(e) {
                    return "form"in e ? e.parentNode && !1 === e.disabled ? "label"in e ? "label"in e.parentNode ? e.parentNode.disabled === t : e.disabled === t : e.isDisabled === t || e.isDisabled !== !t && R(e) === t : e.disabled === t : "label"in e && e.disabled === t
                }
            }
            function X(a) {
                return F(function(o) {
                    return o = +o,
                    F(function(e, t) {
                        var n, r = a([], e.length, o), i = r.length;
                        while (i--)
                            e[n = r[i]] && (e[n] = !(t[n] = e[n]))
                    })
                })
            }
            function U(e) {
                return e && "undefined" != typeof e.getElementsByTagName && e
            }
            function V(e) {
                var t, n = e ? e.ownerDocument || e : ye;
                return n != T && 9 === n.nodeType && n.documentElement && (r = (T = n).documentElement,
                C = !ce.isXMLDoc(T),
                i = r.matches || r.webkitMatchesSelector || r.msMatchesSelector,
                r.msMatchesSelector && ye != T && (t = T.defaultView) && t.top !== t && t.addEventListener("unload", M),
                le.getById = $(function(e) {
                    return r.appendChild(e).id = ce.expando,
                    !T.getElementsByName || !T.getElementsByName(ce.expando).length
                }),
                le.disconnectedMatch = $(function(e) {
                    return i.call(e, "*")
                }),
                le.scope = $(function() {
                    return T.querySelectorAll(":scope")
                }),
                le.cssHas = $(function() {
                    try {
                        return T.querySelector(":has(*,:jqfake)"),
                        !1
                    } catch (e) {
                        return !0
                    }
                }),
                le.getById ? (b.filter.ID = function(e) {
                    var t = e.replace(O, P);
                    return function(e) {
                        return e.getAttribute("id") === t
                    }
                }
                ,
                b.find.ID = function(e, t) {
                    if ("undefined" != typeof t.getElementById && C) {
                        var n = t.getElementById(e);
                        return n ? [n] : []
                    }
                }
                ) : (b.filter.ID = function(e) {
                    var n = e.replace(O, P);
                    return function(e) {
                        var t = "undefined" != typeof e.getAttributeNode && e.getAttributeNode("id");
                        return t && t.value === n
                    }
                }
                ,
                b.find.ID = function(e, t) {
                    if ("undefined" != typeof t.getElementById && C) {
                        var n, r, i, o = t.getElementById(e);
                        if (o) {
                            if ((n = o.getAttributeNode("id")) && n.value === e)
                                return [o];
                            i = t.getElementsByName(e),
                            r = 0;
                            while (o = i[r++])
                                if ((n = o.getAttributeNode("id")) && n.value === e)
                                    return [o]
                        }
                        return []
                    }
                }
                ),
                b.find.TAG = function(e, t) {
                    return "undefined" != typeof t.getElementsByTagName ? t.getElementsByTagName(e) : t.querySelectorAll(e)
                }
                ,
                b.find.CLASS = function(e, t) {
                    if ("undefined" != typeof t.getElementsByClassName && C)
                        return t.getElementsByClassName(e)
                }
                ,
                d = [],
                $(function(e) {
                    var t;
                    r.appendChild(e).innerHTML = "<a id='" + S + "' href='' disabled='disabled'></a><select id='" + S + "-\r\\' disabled='disabled'><option selected=''></option></select>",
                    e.querySelectorAll("[selected]").length || d.push("\\[" + ge + "*(?:value|" + f + ")"),
                    e.querySelectorAll("[id~=" + S + "-]").length || d.push("~="),
                    e.querySelectorAll("a#" + S + "+*").length || d.push(".#.+[+~]"),
                    e.querySelectorAll(":checked").length || d.push(":checked"),
                    (t = T.createElement("input")).setAttribute("type", "hidden"),
                    e.appendChild(t).setAttribute("name", "D"),
                    r.appendChild(e).disabled = !0,
                    2 !== e.querySelectorAll(":disabled").length && d.push(":enabled", ":disabled"),
                    (t = T.createElement("input")).setAttribute("name", ""),
                    e.appendChild(t),
                    e.querySelectorAll("[name='']").length || d.push("\\[" + ge + "*name" + ge + "*=" + ge + "*(?:''|\"\")")
                }),
                le.cssHas || d.push(":has"),
                d = d.length && new RegExp(d.join("|")),
                l = function(e, t) {
                    if (e === t)
                        return a = !0,
                        0;
                    var n = !e.compareDocumentPosition - !t.compareDocumentPosition;
                    return n || (1 & (n = (e.ownerDocument || e) == (t.ownerDocument || t) ? e.compareDocumentPosition(t) : 1) || !le.sortDetached && t.compareDocumentPosition(e) === n ? e === T || e.ownerDocument == ye && I.contains(ye, e) ? -1 : t === T || t.ownerDocument == ye && I.contains(ye, t) ? 1 : o ? se.call(o, e) - se.call(o, t) : 0 : 4 & n ? -1 : 1)
                }
                ),
                T
            }
            for (e in I.matches = function(e, t) {
                return I(e, null, null, t)
            }
            ,
            I.matchesSelector = function(e, t) {
                if (V(e),
                C && !h[t + " "] && (!d || !d.test(t)))
                    try {
                        var n = i.call(e, t);
                        if (n || le.disconnectedMatch || e.document && 11 !== e.document.nodeType)
                            return n
                    } catch (e) {
                        h(t, !0)
                    }
                return 0 < I(t, T, null, [e]).length
            }
            ,
            I.contains = function(e, t) {
                return (e.ownerDocument || e) != T && V(e),
                ce.contains(e, t)
            }
            ,
            I.attr = function(e, t) {
                (e.ownerDocument || e) != T && V(e);
                var n = b.attrHandle[t.toLowerCase()]
                  , r = n && ue.call(b.attrHandle, t.toLowerCase()) ? n(e, t, !C) : void 0;
                return void 0 !== r ? r : e.getAttribute(t)
            }
            ,
            I.error = function(e) {
                throw new Error("Syntax error, unrecognized expression: " + e)
            }
            ,
            ce.uniqueSort = function(e) {
                var t, n = [], r = 0, i = 0;
                if (a = !le.sortStable,
                o = !le.sortStable && ae.call(e, 0),
                de.call(e, l),
                a) {
                    while (t = e[i++])
                        t === e[i] && (r = n.push(i));
                    while (r--)
                        he.call(e, n[r], 1)
                }
                return o = null,
                e
            }
            ,
            ce.fn.uniqueSort = function() {
                return this.pushStack(ce.uniqueSort(ae.apply(this)))
            }
            ,
            (b = ce.expr = {
                cacheLength: 50,
                createPseudo: F,
                match: D,
                attrHandle: {},
                find: {},
                relative: {
                    ">": {
                        dir: "parentNode",
                        first: !0
                    },
                    " ": {
                        dir: "parentNode"
                    },
                    "+": {
                        dir: "previousSibling",
                        first: !0
                    },
                    "~": {
                        dir: "previousSibling"
                    }
                },
                preFilter: {
                    ATTR: function(e) {
                        return e[1] = e[1].replace(O, P),
                        e[3] = (e[3] || e[4] || e[5] || "").replace(O, P),
                        "~=" === e[2] && (e[3] = " " + e[3] + " "),
                        e.slice(0, 4)
                    },
                    CHILD: function(e) {
                        return e[1] = e[1].toLowerCase(),
                        "nth" === e[1].slice(0, 3) ? (e[3] || I.error(e[0]),
                        e[4] = +(e[4] ? e[5] + (e[6] || 1) : 2 * ("even" === e[3] || "odd" === e[3])),
                        e[5] = +(e[7] + e[8] || "odd" === e[3])) : e[3] && I.error(e[0]),
                        e
                    },
                    PSEUDO: function(e) {
                        var t, n = !e[6] && e[2];
                        return D.CHILD.test(e[0]) ? null : (e[3] ? e[2] = e[4] || e[5] || "" : n && j.test(n) && (t = Y(n, !0)) && (t = n.indexOf(")", n.length - t) - n.length) && (e[0] = e[0].slice(0, t),
                        e[2] = n.slice(0, t)),
                        e.slice(0, 3))
                    }
                },
                filter: {
                    TAG: function(e) {
                        var t = e.replace(O, P).toLowerCase();
                        return "*" === e ? function() {
                            return !0
                        }
                        : function(e) {
                            return fe(e, t)
                        }
                    },
                    CLASS: function(e) {
                        var t = s[e + " "];
                        return t || (t = new RegExp("(^|" + ge + ")" + e + "(" + ge + "|$)")) && s(e, function(e) {
                            return t.test("string" == typeof e.className && e.className || "undefined" != typeof e.getAttribute && e.getAttribute("class") || "")
                        })
                    },
                    ATTR: function(n, r, i) {
                        return function(e) {
                            var t = I.attr(e, n);
                            return null == t ? "!=" === r : !r || (t += "",
                            "=" === r ? t === i : "!=" === r ? t !== i : "^=" === r ? i && 0 === t.indexOf(i) : "*=" === r ? i && -1 < t.indexOf(i) : "$=" === r ? i && t.slice(-i.length) === i : "~=" === r ? -1 < (" " + t.replace(v, " ") + " ").indexOf(i) : "|=" === r && (t === i || t.slice(0, i.length + 1) === i + "-"))
                        }
                    },
                    CHILD: function(d, e, t, h, g) {
                        var v = "nth" !== d.slice(0, 3)
                          , y = "last" !== d.slice(-4)
                          , m = "of-type" === e;
                        return 1 === h && 0 === g ? function(e) {
                            return !!e.parentNode
                        }
                        : function(e, t, n) {
                            var r, i, o, a, s, u = v !== y ? "nextSibling" : "previousSibling", l = e.parentNode, c = m && e.nodeName.toLowerCase(), f = !n && !m, p = !1;
                            if (l) {
                                if (v) {
                                    while (u) {
                                        o = e;
                                        while (o = o[u])
                                            if (m ? fe(o, c) : 1 === o.nodeType)
                                                return !1;
                                        s = u = "only" === d && !s && "nextSibling"
                                    }
                                    return !0
                                }
                                if (s = [y ? l.firstChild : l.lastChild],
                                y && f) {
                                    p = (a = (r = (i = l[S] || (l[S] = {}))[d] || [])[0] === E && r[1]) && r[2],
                                    o = a && l.childNodes[a];
                                    while (o = ++a && o && o[u] || (p = a = 0) || s.pop())
                                        if (1 === o.nodeType && ++p && o === e) {
                                            i[d] = [E, a, p];
                                            break
                                        }
                                } else if (f && (p = a = (r = (i = e[S] || (e[S] = {}))[d] || [])[0] === E && r[1]),
                                !1 === p)
                                    while (o = ++a && o && o[u] || (p = a = 0) || s.pop())
                                        if ((m ? fe(o, c) : 1 === o.nodeType) && ++p && (f && ((i = o[S] || (o[S] = {}))[d] = [E, p]),
                                        o === e))
                                            break;
                                return (p -= g) === h || p % h == 0 && 0 <= p / h
                            }
                        }
                    },
                    PSEUDO: function(e, o) {
                        var t, a = b.pseudos[e] || b.setFilters[e.toLowerCase()] || I.error("unsupported pseudo: " + e);
                        return a[S] ? a(o) : 1 < a.length ? (t = [e, e, "", o],
                        b.setFilters.hasOwnProperty(e.toLowerCase()) ? F(function(e, t) {
                            var n, r = a(e, o), i = r.length;
                            while (i--)
                                e[n = se.call(e, r[i])] = !(t[n] = r[i])
                        }) : function(e) {
                            return a(e, 0, t)
                        }
                        ) : a
                    }
                },
                pseudos: {
                    not: F(function(e) {
                        var r = []
                          , i = []
                          , s = ne(e.replace(ve, "$1"));
                        return s[S] ? F(function(e, t, n, r) {
                            var i, o = s(e, null, r, []), a = e.length;
                            while (a--)
                                (i = o[a]) && (e[a] = !(t[a] = i))
                        }) : function(e, t, n) {
                            return r[0] = e,
                            s(r, null, n, i),
                            r[0] = null,
                            !i.pop()
                        }
                    }),
                    has: F(function(t) {
                        return function(e) {
                            return 0 < I(t, e).length
                        }
                    }),
                    contains: F(function(t) {
                        return t = t.replace(O, P),
                        function(e) {
                            return -1 < (e.textContent || ce.text(e)).indexOf(t)
                        }
                    }),
                    lang: F(function(n) {
                        return A.test(n || "") || I.error("unsupported lang: " + n),
                        n = n.replace(O, P).toLowerCase(),
                        function(e) {
                            var t;
                            do {
                                if (t = C ? e.lang : e.getAttribute("xml:lang") || e.getAttribute("lang"))
                                    return (t = t.toLowerCase()) === n || 0 === t.indexOf(n + "-")
                            } while ((e = e.parentNode) && 1 === e.nodeType);
                            return !1
                        }
                    }),
                    target: function(e) {
                        var t = ie.location && ie.location.hash;
                        return t && t.slice(1) === e.id
                    },
                    root: function(e) {
                        return e === r
                    },
                    focus: function(e) {
                        return e === function() {
                            try {
                                return T.activeElement
                            } catch (e) {}
                        }() && T.hasFocus() && !!(e.type || e.href || ~e.tabIndex)
                    },
                    enabled: z(!1),
                    disabled: z(!0),
                    checked: function(e) {
                        return fe(e, "input") && !!e.checked || fe(e, "option") && !!e.selected
                    },
                    selected: function(e) {
                        return e.parentNode && e.parentNode.selectedIndex,
                        !0 === e.selected
                    },
                    empty: function(e) {
                        for (e = e.firstChild; e; e = e.nextSibling)
                            if (e.nodeType < 6)
                                return !1;
                        return !0
                    },
                    parent: function(e) {
                        return !b.pseudos.empty(e)
                    },
                    header: function(e) {
                        return q.test(e.nodeName)
                    },
                    input: function(e) {
                        return N.test(e.nodeName)
                    },
                    button: function(e) {
                        return fe(e, "input") && "button" === e.type || fe(e, "button")
                    },
                    text: function(e) {
                        var t;
                        return fe(e, "input") && "text" === e.type && (null == (t = e.getAttribute("type")) || "text" === t.toLowerCase())
                    },
                    first: X(function() {
                        return [0]
                    }),
                    last: X(function(e, t) {
                        return [t - 1]
                    }),
                    eq: X(function(e, t, n) {
                        return [n < 0 ? n + t : n]
                    }),
                    even: X(function(e, t) {
                        for (var n = 0; n < t; n += 2)
                            e.push(n);
                        return e
                    }),
                    odd: X(function(e, t) {
                        for (var n = 1; n < t; n += 2)
                            e.push(n);
                        return e
                    }),
                    lt: X(function(e, t, n) {
                        var r;
                        for (r = n < 0 ? n + t : t < n ? t : n; 0 <= --r; )
                            e.push(r);
                        return e
                    }),
                    gt: X(function(e, t, n) {
                        for (var r = n < 0 ? n + t : n; ++r < t; )
                            e.push(r);
                        return e
                    })
                }
            }).pseudos.nth = b.pseudos.eq,
            {
                radio: !0,
                checkbox: !0,
                file: !0,
                password: !0,
                image: !0
            })
                b.pseudos[e] = B(e);
            for (e in {
                submit: !0,
                reset: !0
            })
                b.pseudos[e] = _(e);
            function G() {}
            function Y(e, t) {
                var n, r, i, o, a, s, u, l = c[e + " "];
                if (l)
                    return t ? 0 : l.slice(0);
                a = e,
                s = [],
                u = b.preFilter;
                while (a) {
                    for (o in n && !(r = y.exec(a)) || (r && (a = a.slice(r[0].length) || a),
                    s.push(i = [])),
                    n = !1,
                    (r = m.exec(a)) && (n = r.shift(),
                    i.push({
                        value: n,
                        type: r[0].replace(ve, " ")
                    }),
                    a = a.slice(n.length)),
                    b.filter)
                        !(r = D[o].exec(a)) || u[o] && !(r = u[o](r)) || (n = r.shift(),
                        i.push({
                            value: n,
                            type: o,
                            matches: r
                        }),
                        a = a.slice(n.length));
                    if (!n)
                        break
                }
                return t ? a.length : a ? I.error(e) : c(e, s).slice(0)
            }
            function Q(e) {
                for (var t = 0, n = e.length, r = ""; t < n; t++)
                    r += e[t].value;
                return r
            }
            function J(a, e, t) {
                var s = e.dir
                  , u = e.next
                  , l = u || s
                  , c = t && "parentNode" === l
                  , f = n++;
                return e.first ? function(e, t, n) {
                    while (e = e[s])
                        if (1 === e.nodeType || c)
                            return a(e, t, n);
                    return !1
                }
                : function(e, t, n) {
                    var r, i, o = [E, f];
                    if (n) {
                        while (e = e[s])
                            if ((1 === e.nodeType || c) && a(e, t, n))
                                return !0
                    } else
                        while (e = e[s])
                            if (1 === e.nodeType || c)
                                if (i = e[S] || (e[S] = {}),
                                u && fe(e, u))
                                    e = e[s] || e;
                                else {
                                    if ((r = i[l]) && r[0] === E && r[1] === f)
                                        return o[2] = r[2];
                                    if ((i[l] = o)[2] = a(e, t, n))
                                        return !0
                                }
                    return !1
                }
            }
            function K(i) {
                return 1 < i.length ? function(e, t, n) {
                    var r = i.length;
                    while (r--)
                        if (!i[r](e, t, n))
                            return !1;
                    return !0
                }
                : i[0]
            }
            function Z(e, t, n, r, i) {
                for (var o, a = [], s = 0, u = e.length, l = null != t; s < u; s++)
                    (o = e[s]) && (n && !n(o, r, i) || (a.push(o),
                    l && t.push(s)));
                return a
            }
            function ee(d, h, g, v, y, e) {
                return v && !v[S] && (v = ee(v)),
                y && !y[S] && (y = ee(y, e)),
                F(function(e, t, n, r) {
                    var i, o, a, s, u = [], l = [], c = t.length, f = e || function(e, t, n) {
                        for (var r = 0, i = t.length; r < i; r++)
                            I(e, t[r], n);
                        return n
                    }(h || "*", n.nodeType ? [n] : n, []), p = !d || !e && h ? f : Z(f, u, d, n, r);
                    if (g ? g(p, s = y || (e ? d : c || v) ? [] : t, n, r) : s = p,
                    v) {
                        i = Z(s, l),
                        v(i, [], n, r),
                        o = i.length;
                        while (o--)
                            (a = i[o]) && (s[l[o]] = !(p[l[o]] = a))
                    }
                    if (e) {
                        if (y || d) {
                            if (y) {
                                i = [],
                                o = s.length;
                                while (o--)
                                    (a = s[o]) && i.push(p[o] = a);
                                y(null, s = [], i, r)
                            }
                            o = s.length;
                            while (o--)
                                (a = s[o]) && -1 < (i = y ? se.call(e, a) : u[o]) && (e[i] = !(t[i] = a))
                        }
                    } else
                        s = Z(s === t ? s.splice(c, s.length) : s),
                        y ? y(null, t, s, r) : k.apply(t, s)
                })
            }
            function te(e) {
                for (var i, t, n, r = e.length, o = b.relative[e[0].type], a = o || b.relative[" "], s = o ? 1 : 0, u = J(function(e) {
                    return e === i
                }, a, !0), l = J(function(e) {
                    return -1 < se.call(i, e)
                }, a, !0), c = [function(e, t, n) {
                    var r = !o && (n || t != w) || ((i = t).nodeType ? u(e, t, n) : l(e, t, n));
                    return i = null,
                    r
                }
                ]; s < r; s++)
                    if (t = b.relative[e[s].type])
                        c = [J(K(c), t)];
                    else {
                        if ((t = b.filter[e[s].type].apply(null, e[s].matches))[S]) {
                            for (n = ++s; n < r; n++)
                                if (b.relative[e[n].type])
                                    break;
                            return ee(1 < s && K(c), 1 < s && Q(e.slice(0, s - 1).concat({
                                value: " " === e[s - 2].type ? "*" : ""
                            })).replace(ve, "$1"), t, s < n && te(e.slice(s, n)), n < r && te(e = e.slice(n)), n < r && Q(e))
                        }
                        c.push(t)
                    }
                return K(c)
            }
            function ne(e, t) {
                var n, v, y, m, x, r, i = [], o = [], a = u[e + " "];
                if (!a) {
                    t || (t = Y(e)),
                    n = t.length;
                    while (n--)
                        (a = te(t[n]))[S] ? i.push(a) : o.push(a);
                    (a = u(e, (v = o,
                    m = 0 < (y = i).length,
                    x = 0 < v.length,
                    r = function(e, t, n, r, i) {
                        var o, a, s, u = 0, l = "0", c = e && [], f = [], p = w, d = e || x && b.find.TAG("*", i), h = E += null == p ? 1 : Math.random() || .1, g = d.length;
                        for (i && (w = t == T || t || i); l !== g && null != (o = d[l]); l++) {
                            if (x && o) {
                                a = 0,
                                t || o.ownerDocument == T || (V(o),
                                n = !C);
                                while (s = v[a++])
                                    if (s(o, t || T, n)) {
                                        k.call(r, o);
                                        break
                                    }
                                i && (E = h)
                            }
                            m && ((o = !s && o) && u--,
                            e && c.push(o))
                        }
                        if (u += l,
                        m && l !== u) {
                            a = 0;
                            while (s = y[a++])
                                s(c, f, t, n);
                            if (e) {
                                if (0 < u)
                                    while (l--)
                                        c[l] || f[l] || (f[l] = pe.call(r));
                                f = Z(f)
                            }
                            k.apply(r, f),
                            i && !e && 0 < f.length && 1 < u + y.length && ce.uniqueSort(r)
                        }
                        return i && (E = h,
                        w = p),
                        c
                    }
                    ,
                    m ? F(r) : r))).selector = e
                }
                return a
            }
            function re(e, t, n, r) {
                var i, o, a, s, u, l = "function" == typeof e && e, c = !r && Y(e = l.selector || e);
                if (n = n || [],
                1 === c.length) {
                    if (2 < (o = c[0] = c[0].slice(0)).length && "ID" === (a = o[0]).type && 9 === t.nodeType && C && b.relative[o[1].type]) {
                        if (!(t = (b.find.ID(a.matches[0].replace(O, P), t) || [])[0]))
                            return n;
                        l && (t = t.parentNode),
                        e = e.slice(o.shift().value.length)
                    }
                    i = D.needsContext.test(e) ? 0 : o.length;
                    while (i--) {
                        if (a = o[i],
                        b.relative[s = a.type])
                            break;
                        if ((u = b.find[s]) && (r = u(a.matches[0].replace(O, P), H.test(o[0].type) && U(t.parentNode) || t))) {
                            if (o.splice(i, 1),
                            !(e = r.length && Q(o)))
                                return k.apply(n, r),
                                n;
                            break
                        }
                    }
                }
                return (l || ne(e, c))(r, t, !C, n, !t || H.test(e) && U(t.parentNode) || t),
                n
            }
            G.prototype = b.filters = b.pseudos,
            b.setFilters = new G,
            le.sortStable = S.split("").sort(l).join("") === S,
            V(),
            le.sortDetached = $(function(e) {
                return 1 & e.compareDocumentPosition(T.createElement("fieldset"))
            }),
            ce.find = I,
            ce.expr[":"] = ce.expr.pseudos,
            ce.unique = ce.uniqueSort,
            I.compile = ne,
            I.select = re,
            I.setDocument = V,
            I.tokenize = Y,
            I.escape = ce.escapeSelector,
            I.getText = ce.text,
            I.isXML = ce.isXMLDoc,
            I.selectors = ce.expr,
            I.support = ce.support,
            I.uniqueSort = ce.uniqueSort
        }();
        var d = function(e, t, n) {
            var r = []
              , i = void 0 !== n;
            while ((e = e[t]) && 9 !== e.nodeType)
                if (1 === e.nodeType) {
                    if (i && ce(e).is(n))
                        break;
                    r.push(e)
                }
            return r
        }
          , h = function(e, t) {
            for (var n = []; e; e = e.nextSibling)
                1 === e.nodeType && e !== t && n.push(e);
            return n
        }
          , b = ce.expr.match.needsContext
          , w = /^<([a-z][^\/\0>:\x20\t\r\n\f]*)[\x20\t\r\n\f]*\/?>(?:<\/\1>|)$/i;
        function T(e, n, r) {
            return v(n) ? ce.grep(e, function(e, t) {
                return !!n.call(e, t, e) !== r
            }) : n.nodeType ? ce.grep(e, function(e) {
                return e === n !== r
            }) : "string" != typeof n ? ce.grep(e, function(e) {
                return -1 < se.call(n, e) !== r
            }) : ce.filter(n, e, r)
        }
        ce.filter = function(e, t, n) {
            var r = t[0];
            return n && (e = ":not(" + e + ")"),
            1 === t.length && 1 === r.nodeType ? ce.find.matchesSelector(r, e) ? [r] : [] : ce.find.matches(e, ce.grep(t, function(e) {
                return 1 === e.nodeType
            }))
        }
        ,
        ce.fn.extend({
            find: function(e) {
                var t, n, r = this.length, i = this;
                if ("string" != typeof e)
                    return this.pushStack(ce(e).filter(function() {
                        for (t = 0; t < r; t++)
                            if (ce.contains(i[t], this))
                                return !0
                    }));
                for (n = this.pushStack([]),
                t = 0; t < r; t++)
                    ce.find(e, i[t], n);
                return 1 < r ? ce.uniqueSort(n) : n
            },
            filter: function(e) {
                return this.pushStack(T(this, e || [], !1))
            },
            not: function(e) {
                return this.pushStack(T(this, e || [], !0))
            },
            is: function(e) {
                return !!T(this, "string" == typeof e && b.test(e) ? ce(e) : e || [], !1).length
            }
        });
        var k, S = /^(?:\s*(<[\w\W]+>)[^>]*|#([\w-]+))$/;
        (ce.fn.init = function(e, t, n) {
            var r, i;
            if (!e)
                return this;
            if (n = n || k,
            "string" == typeof e) {
                if (!(r = "<" === e[0] && ">" === e[e.length - 1] && 3 <= e.length ? [null, e, null] : S.exec(e)) || !r[1] && t)
                    return !t || t.jquery ? (t || n).find(e) : this.constructor(t).find(e);
                if (r[1]) {
                    if (t = t instanceof ce ? t[0] : t,
                    ce.merge(this, ce.parseHTML(r[1], t && t.nodeType ? t.ownerDocument || t : C, !0)),
                    w.test(r[1]) && ce.isPlainObject(t))
                        for (r in t)
                            v(this[r]) ? this[r](t[r]) : this.attr(r, t[r]);
                    return this
                }
                return (i = C.getElementById(r[2])) && (this[0] = i,
                this.length = 1),
                this
            }
            return e.nodeType ? (this[0] = e,
            this.length = 1,
            this) : v(e) ? void 0 !== n.ready ? n.ready(e) : e(ce) : ce.makeArray(e, this)
        }
        ).prototype = ce.fn,
        k = ce(C);
        var E = /^(?:parents|prev(?:Until|All))/
          , j = {
            children: !0,
            contents: !0,
            next: !0,
            prev: !0
        };
        function A(e, t) {
            while ((e = e[t]) && 1 !== e.nodeType)
                ;
            return e
        }
        ce.fn.extend({
            has: function(e) {
                var t = ce(e, this)
                  , n = t.length;
                return this.filter(function() {
                    for (var e = 0; e < n; e++)
                        if (ce.contains(this, t[e]))
                            return !0
                })
            },
            closest: function(e, t) {
                var n, r = 0, i = this.length, o = [], a = "string" != typeof e && ce(e);
                if (!b.test(e))
                    for (; r < i; r++)
                        for (n = this[r]; n && n !== t; n = n.parentNode)
                            if (n.nodeType < 11 && (a ? -1 < a.index(n) : 1 === n.nodeType && ce.find.matchesSelector(n, e))) {
                                o.push(n);
                                break
                            }
                return this.pushStack(1 < o.length ? ce.uniqueSort(o) : o)
            },
            index: function(e) {
                return e ? "string" == typeof e ? se.call(ce(e), this[0]) : se.call(this, e.jquery ? e[0] : e) : this[0] && this[0].parentNode ? this.first().prevAll().length : -1
            },
            add: function(e, t) {
                return this.pushStack(ce.uniqueSort(ce.merge(this.get(), ce(e, t))))
            },
            addBack: function(e) {
                return this.add(null == e ? this.prevObject : this.prevObject.filter(e))
            }
        }),
        ce.each({
            parent: function(e) {
                var t = e.parentNode;
                return t && 11 !== t.nodeType ? t : null
            },
            parents: function(e) {
                return d(e, "parentNode")
            },
            parentsUntil: function(e, t, n) {
                return d(e, "parentNode", n)
            },
            next: function(e) {
                return A(e, "nextSibling")
            },
            prev: function(e) {
                return A(e, "previousSibling")
            },
            nextAll: function(e) {
                return d(e, "nextSibling")
            },
            prevAll: function(e) {
                return d(e, "previousSibling")
            },
            nextUntil: function(e, t, n) {
                return d(e, "nextSibling", n)
            },
            prevUntil: function(e, t, n) {
                return d(e, "previousSibling", n)
            },
            siblings: function(e) {
                return h((e.parentNode || {}).firstChild, e)
            },
            children: function(e) {
                return h(e.firstChild)
            },
            contents: function(e) {
                return null != e.contentDocument && r(e.contentDocument) ? e.contentDocument : (fe(e, "template") && (e = e.content || e),
                ce.merge([], e.childNodes))
            }
        }, function(r, i) {
            ce.fn[r] = function(e, t) {
                var n = ce.map(this, i, e);
                return "Until" !== r.slice(-5) && (t = e),
                t && "string" == typeof t && (n = ce.filter(t, n)),
                1 < this.length && (j[r] || ce.uniqueSort(n),
                E.test(r) && n.reverse()),
                this.pushStack(n)
            }
        });
        var D = /[^\x20\t\r\n\f]+/g;
        function N(e) {
            return e
        }
        function q(e) {
            throw e
        }
        function L(e, t, n, r) {
            var i;
            try {
                e && v(i = e.promise) ? i.call(e).done(t).fail(n) : e && v(i = e.then) ? i.call(e, t, n) : t.apply(void 0, [e].slice(r))
            } catch (e) {
                n.apply(void 0, [e])
            }
        }
        ce.Callbacks = function(r) {
            var e, n;
            r = "string" == typeof r ? (e = r,
            n = {},
            ce.each(e.match(D) || [], function(e, t) {
                n[t] = !0
            }),
            n) : ce.extend({}, r);
            var i, t, o, a, s = [], u = [], l = -1, c = function() {
                for (a = a || r.once,
                o = i = !0; u.length; l = -1) {
                    t = u.shift();
                    while (++l < s.length)
                        !1 === s[l].apply(t[0], t[1]) && r.stopOnFalse && (l = s.length,
                        t = !1)
                }
                r.memory || (t = !1),
                i = !1,
                a && (s = t ? [] : "")
            }, f = {
                add: function() {
                    return s && (t && !i && (l = s.length - 1,
                    u.push(t)),
                    function n(e) {
                        ce.each(e, function(e, t) {
                            v(t) ? r.unique && f.has(t) || s.push(t) : t && t.length && "string" !== x(t) && n(t)
                        })
                    }(arguments),
                    t && !i && c()),
                    this
                },
                remove: function() {
                    return ce.each(arguments, function(e, t) {
                        var n;
                        while (-1 < (n = ce.inArray(t, s, n)))
                            s.splice(n, 1),
                            n <= l && l--
                    }),
                    this
                },
                has: function(e) {
                    return e ? -1 < ce.inArray(e, s) : 0 < s.length
                },
                empty: function() {
                    return s && (s = []),
                    this
                },
                disable: function() {
                    return a = u = [],
                    s = t = "",
                    this
                },
                disabled: function() {
                    return !s
                },
                lock: function() {
                    return a = u = [],
                    t || i || (s = t = ""),
                    this
                },
                locked: function() {
                    return !!a
                },
                fireWith: function(e, t) {
                    return a || (t = [e, (t = t || []).slice ? t.slice() : t],
                    u.push(t),
                    i || c()),
                    this
                },
                fire: function() {
                    return f.fireWith(this, arguments),
                    this
                },
                fired: function() {
                    return !!o
                }
            };
            return f
        }
        ,
        ce.extend({
            Deferred: function(e) {
                var o = [["notify", "progress", ce.Callbacks("memory"), ce.Callbacks("memory"), 2], ["resolve", "done", ce.Callbacks("once memory"), ce.Callbacks("once memory"), 0, "resolved"], ["reject", "fail", ce.Callbacks("once memory"), ce.Callbacks("once memory"), 1, "rejected"]]
                  , i = "pending"
                  , a = {
                    state: function() {
                        return i
                    },
                    always: function() {
                        return s.done(arguments).fail(arguments),
                        this
                    },
                    "catch": function(e) {
                        return a.then(null, e)
                    },
                    pipe: function() {
                        var i = arguments;
                        return ce.Deferred(function(r) {
                            ce.each(o, function(e, t) {
                                var n = v(i[t[4]]) && i[t[4]];
                                s[t[1]](function() {
                                    var e = n && n.apply(this, arguments);
                                    e && v(e.promise) ? e.promise().progress(r.notify).done(r.resolve).fail(r.reject) : r[t[0] + "With"](this, n ? [e] : arguments)
                                })
                            }),
                            i = null
                        }).promise()
                    },
                    then: function(t, n, r) {
                        var u = 0;
                        function l(i, o, a, s) {
                            return function() {
                                var n = this
                                  , r = arguments
                                  , e = function() {
                                    var e, t;
                                    if (!(i < u)) {
                                        if ((e = a.apply(n, r)) === o.promise())
                                            throw new TypeError("Thenable self-resolution");
                                        t = e && ("object" == typeof e || "function" == typeof e) && e.then,
                                        v(t) ? s ? t.call(e, l(u, o, N, s), l(u, o, q, s)) : (u++,
                                        t.call(e, l(u, o, N, s), l(u, o, q, s), l(u, o, N, o.notifyWith))) : (a !== N && (n = void 0,
                                        r = [e]),
                                        (s || o.resolveWith)(n, r))
                                    }
                                }
                                  , t = s ? e : function() {
                                    try {
                                        e()
                                    } catch (e) {
                                        ce.Deferred.exceptionHook && ce.Deferred.exceptionHook(e, t.error),
                                        u <= i + 1 && (a !== q && (n = void 0,
                                        r = [e]),
                                        o.rejectWith(n, r))
                                    }
                                }
                                ;
                                i ? t() : (ce.Deferred.getErrorHook ? t.error = ce.Deferred.getErrorHook() : ce.Deferred.getStackHook && (t.error = ce.Deferred.getStackHook()),
                                ie.setTimeout(t))
                            }
                        }
                        return ce.Deferred(function(e) {
                            o[0][3].add(l(0, e, v(r) ? r : N, e.notifyWith)),
                            o[1][3].add(l(0, e, v(t) ? t : N)),
                            o[2][3].add(l(0, e, v(n) ? n : q))
                        }).promise()
                    },
                    promise: function(e) {
                        return null != e ? ce.extend(e, a) : a
                    }
                }
                  , s = {};
                return ce.each(o, function(e, t) {
                    var n = t[2]
                      , r = t[5];
                    a[t[1]] = n.add,
                    r && n.add(function() {
                        i = r
                    }, o[3 - e][2].disable, o[3 - e][3].disable, o[0][2].lock, o[0][3].lock),
                    n.add(t[3].fire),
                    s[t[0]] = function() {
                        return s[t[0] + "With"](this === s ? void 0 : this, arguments),
                        this
                    }
                    ,
                    s[t[0] + "With"] = n.fireWith
                }),
                a.promise(s),
                e && e.call(s, s),
                s
            },
            when: function(e) {
                var n = arguments.length
                  , t = n
                  , r = Array(t)
                  , i = ae.call(arguments)
                  , o = ce.Deferred()
                  , a = function(t) {
                    return function(e) {
                        r[t] = this,
                        i[t] = 1 < arguments.length ? ae.call(arguments) : e,
                        --n || o.resolveWith(r, i)
                    }
                };
                if (n <= 1 && (L(e, o.done(a(t)).resolve, o.reject, !n),
                "pending" === o.state() || v(i[t] && i[t].then)))
                    return o.then();
                while (t--)
                    L(i[t], a(t), o.reject);
                return o.promise()
            }
        });
        var H = /^(Eval|Internal|Range|Reference|Syntax|Type|URI)Error$/;
        ce.Deferred.exceptionHook = function(e, t) {
            ie.console && ie.console.warn && e && H.test(e.name) && ie.console.warn("jQuery.Deferred exception: " + e.message, e.stack, t)
        }
        ,
        ce.readyException = function(e) {
            ie.setTimeout(function() {
                throw e
            })
        }
        ;
        var O = ce.Deferred();
        function P() {
            C.removeEventListener("DOMContentLoaded", P),
            ie.removeEventListener("load", P),
            ce.ready()
        }
        ce.fn.ready = function(e) {
            return O.then(e)["catch"](function(e) {
                ce.readyException(e)
            }),
            this
        }
        ,
        ce.extend({
            isReady: !1,
            readyWait: 1,
            ready: function(e) {
                (!0 === e ? --ce.readyWait : ce.isReady) || (ce.isReady = !0) !== e && 0 < --ce.readyWait || O.resolveWith(C, [ce])
            }
        }),
        ce.ready.then = O.then,
        "complete" === C.readyState || "loading" !== C.readyState && !C.documentElement.doScroll ? ie.setTimeout(ce.ready) : (C.addEventListener("DOMContentLoaded", P),
        ie.addEventListener("load", P));
        var M = function(e, t, n, r, i, o, a) {
            var s = 0
              , u = e.length
              , l = null == n;
            if ("object" === x(n))
                for (s in i = !0,
                n)
                    M(e, t, s, n[s], !0, o, a);
            else if (void 0 !== r && (i = !0,
            v(r) || (a = !0),
            l && (a ? (t.call(e, r),
            t = null) : (l = t,
            t = function(e, t, n) {
                return l.call(ce(e), n)
            }
            )),
            t))
                for (; s < u; s++)
                    t(e[s], n, a ? r : r.call(e[s], s, t(e[s], n)));
            return i ? e : l ? t.call(e) : u ? t(e[0], n) : o
        }
          , R = /^-ms-/
          , I = /-([a-z])/g;
        function W(e, t) {
            return t.toUpperCase()
        }
        function F(e) {
            return e.replace(R, "ms-").replace(I, W)
        }
        var $ = function(e) {
            return 1 === e.nodeType || 9 === e.nodeType || !+e.nodeType
        };
        function B() {
            this.expando = ce.expando + B.uid++
        }
        B.uid = 1,
        B.prototype = {
            cache: function(e) {
                var t = e[this.expando];
                return t || (t = {},
                $(e) && (e.nodeType ? e[this.expando] = t : Object.defineProperty(e, this.expando, {
                    value: t,
                    configurable: !0
                }))),
                t
            },
            set: function(e, t, n) {
                var r, i = this.cache(e);
                if ("string" == typeof t)
                    i[F(t)] = n;
                else
                    for (r in t)
                        i[F(r)] = t[r];
                return i
            },
            get: function(e, t) {
                return void 0 === t ? this.cache(e) : e[this.expando] && e[this.expando][F(t)]
            },
            access: function(e, t, n) {
                return void 0 === t || t && "string" == typeof t && void 0 === n ? this.get(e, t) : (this.set(e, t, n),
                void 0 !== n ? n : t)
            },
            remove: function(e, t) {
                var n, r = e[this.expando];
                if (void 0 !== r) {
                    if (void 0 !== t) {
                        n = (t = Array.isArray(t) ? t.map(F) : (t = F(t))in r ? [t] : t.match(D) || []).length;
                        while (n--)
                            delete r[t[n]]
                    }
                    (void 0 === t || ce.isEmptyObject(r)) && (e.nodeType ? e[this.expando] = void 0 : delete e[this.expando])
                }
            },
            hasData: function(e) {
                var t = e[this.expando];
                return void 0 !== t && !ce.isEmptyObject(t)
            }
        };
        var _ = new B
          , z = new B
          , X = /^(?:\{[\w\W]*\}|\[[\w\W]*\])$/
          , U = /[A-Z]/g;
        function V(e, t, n) {
            var r, i;
            if (void 0 === n && 1 === e.nodeType)
                if (r = "data-" + t.replace(U, "-$&").toLowerCase(),
                "string" == typeof (n = e.getAttribute(r))) {
                    try {
                        n = "true" === (i = n) || "false" !== i && ("null" === i ? null : i === +i + "" ? +i : X.test(i) ? JSON.parse(i) : i)
                    } catch (e) {}
                    z.set(e, t, n)
                } else
                    n = void 0;
            return n
        }
        ce.extend({
            hasData: function(e) {
                return z.hasData(e) || _.hasData(e)
            },
            data: function(e, t, n) {
                return z.access(e, t, n)
            },
            removeData: function(e, t) {
                z.remove(e, t)
            },
            _data: function(e, t, n) {
                return _.access(e, t, n)
            },
            _removeData: function(e, t) {
                _.remove(e, t)
            }
        }),
        ce.fn.extend({
            data: function(n, e) {
                var t, r, i, o = this[0], a = o && o.attributes;
                if (void 0 === n) {
                    if (this.length && (i = z.get(o),
                    1 === o.nodeType && !_.get(o, "hasDataAttrs"))) {
                        t = a.length;
                        while (t--)
                            a[t] && 0 === (r = a[t].name).indexOf("data-") && (r = F(r.slice(5)),
                            V(o, r, i[r]));
                        _.set(o, "hasDataAttrs", !0)
                    }
                    return i
                }
                return "object" == typeof n ? this.each(function() {
                    z.set(this, n)
                }) : M(this, function(e) {
                    var t;
                    if (o && void 0 === e)
                        return void 0 !== (t = z.get(o, n)) ? t : void 0 !== (t = V(o, n)) ? t : void 0;
                    this.each(function() {
                        z.set(this, n, e)
                    })
                }, null, e, 1 < arguments.length, null, !0)
            },
            removeData: function(e) {
                return this.each(function() {
                    z.remove(this, e)
                })
            }
        }),
        ce.extend({
            queue: function(e, t, n) {
                var r;
                if (e)
                    return t = (t || "fx") + "queue",
                    r = _.get(e, t),
                    n && (!r || Array.isArray(n) ? r = _.access(e, t, ce.makeArray(n)) : r.push(n)),
                    r || []
            },
            dequeue: function(e, t) {
                t = t || "fx";
                var n = ce.queue(e, t)
                  , r = n.length
                  , i = n.shift()
                  , o = ce._queueHooks(e, t);
                "inprogress" === i && (i = n.shift(),
                r--),
                i && ("fx" === t && n.unshift("inprogress"),
                delete o.stop,
                i.call(e, function() {
                    ce.dequeue(e, t)
                }, o)),
                !r && o && o.empty.fire()
            },
            _queueHooks: function(e, t) {
                var n = t + "queueHooks";
                return _.get(e, n) || _.access(e, n, {
                    empty: ce.Callbacks("once memory").add(function() {
                        _.remove(e, [t + "queue", n])
                    })
                })
            }
        }),
        ce.fn.extend({
            queue: function(t, n) {
                var e = 2;
                return "string" != typeof t && (n = t,
                t = "fx",
                e--),
                arguments.length < e ? ce.queue(this[0], t) : void 0 === n ? this : this.each(function() {
                    var e = ce.queue(this, t, n);
                    ce._queueHooks(this, t),
                    "fx" === t && "inprogress" !== e[0] && ce.dequeue(this, t)
                })
            },
            dequeue: function(e) {
                return this.each(function() {
                    ce.dequeue(this, e)
                })
            },
            clearQueue: function(e) {
                return this.queue(e || "fx", [])
            },
            promise: function(e, t) {
                var n, r = 1, i = ce.Deferred(), o = this, a = this.length, s = function() {
                    --r || i.resolveWith(o, [o])
                };
                "string" != typeof e && (t = e,
                e = void 0),
                e = e || "fx";
                while (a--)
                    (n = _.get(o[a], e + "queueHooks")) && n.empty && (r++,
                    n.empty.add(s));
                return s(),
                i.promise(t)
            }
        });
        var G = /[+-]?(?:\d*\.|)\d+(?:[eE][+-]?\d+|)/.source
          , Y = new RegExp("^(?:([+-])=|)(" + G + ")([a-z%]*)$","i")
          , Q = ["Top", "Right", "Bottom", "Left"]
          , J = C.documentElement
          , K = function(e) {
            return ce.contains(e.ownerDocument, e)
        }
          , Z = {
            composed: !0
        };
        J.getRootNode && (K = function(e) {
            return ce.contains(e.ownerDocument, e) || e.getRootNode(Z) === e.ownerDocument
        }
        );
        var ee = function(e, t) {
            return "none" === (e = t || e).style.display || "" === e.style.display && K(e) && "none" === ce.css(e, "display")
        };
        function te(e, t, n, r) {
            var i, o, a = 20, s = r ? function() {
                return r.cur()
            }
            : function() {
                return ce.css(e, t, "")
            }
            , u = s(), l = n && n[3] || (ce.cssNumber[t] ? "" : "px"), c = e.nodeType && (ce.cssNumber[t] || "px" !== l && +u) && Y.exec(ce.css(e, t));
            if (c && c[3] !== l) {
                u /= 2,
                l = l || c[3],
                c = +u || 1;
                while (a--)
                    ce.style(e, t, c + l),
                    (1 - o) * (1 - (o = s() / u || .5)) <= 0 && (a = 0),
                    c /= o;
                c *= 2,
                ce.style(e, t, c + l),
                n = n || []
            }
            return n && (c = +c || +u || 0,
            i = n[1] ? c + (n[1] + 1) * n[2] : +n[2],
            r && (r.unit = l,
            r.start = c,
            r.end = i)),
            i
        }
        var ne = {};
        function re(e, t) {
            for (var n, r, i, o, a, s, u, l = [], c = 0, f = e.length; c < f; c++)
                (r = e[c]).style && (n = r.style.display,
                t ? ("none" === n && (l[c] = _.get(r, "display") || null,
                l[c] || (r.style.display = "")),
                "" === r.style.display && ee(r) && (l[c] = (u = a = o = void 0,
                a = (i = r).ownerDocument,
                s = i.nodeName,
                (u = ne[s]) || (o = a.body.appendChild(a.createElement(s)),
                u = ce.css(o, "display"),
                o.parentNode.removeChild(o),
                "none" === u && (u = "block"),
                ne[s] = u)))) : "none" !== n && (l[c] = "none",
                _.set(r, "display", n)));
            for (c = 0; c < f; c++)
                null != l[c] && (e[c].style.display = l[c]);
            return e
        }
        ce.fn.extend({
            show: function() {
                return re(this, !0)
            },
            hide: function() {
                return re(this)
            },
            toggle: function(e) {
                return "boolean" == typeof e ? e ? this.show() : this.hide() : this.each(function() {
                    ee(this) ? ce(this).show() : ce(this).hide()
                })
            }
        });
        var xe, be, we = /^(?:checkbox|radio)$/i, Te = /<([a-z][^\/\0>\x20\t\r\n\f]*)/i, Ce = /^$|^module$|\/(?:java|ecma)script/i;
        xe = C.createDocumentFragment().appendChild(C.createElement("div")),
        (be = C.createElement("input")).setAttribute("type", "radio"),
        be.setAttribute("checked", "checked"),
        be.setAttribute("name", "t"),
        xe.appendChild(be),
        le.checkClone = xe.cloneNode(!0).cloneNode(!0).lastChild.checked,
        xe.innerHTML = "<textarea>x</textarea>",
        le.noCloneChecked = !!xe.cloneNode(!0).lastChild.defaultValue,
        xe.innerHTML = "<option></option>",
        le.option = !!xe.lastChild;
        var ke = {
            thead: [1, "<table>", "</table>"],
            col: [2, "<table><colgroup>", "</colgroup></table>"],
            tr: [2, "<table><tbody>", "</tbody></table>"],
            td: [3, "<table><tbody><tr>", "</tr></tbody></table>"],
            _default: [0, "", ""]
        };
        function Se(e, t) {
            var n;
            return n = "undefined" != typeof e.getElementsByTagName ? e.getElementsByTagName(t || "*") : "undefined" != typeof e.querySelectorAll ? e.querySelectorAll(t || "*") : [],
            void 0 === t || t && fe(e, t) ? ce.merge([e], n) : n
        }
        function Ee(e, t) {
            for (var n = 0, r = e.length; n < r; n++)
                _.set(e[n], "globalEval", !t || _.get(t[n], "globalEval"))
        }
        ke.tbody = ke.tfoot = ke.colgroup = ke.caption = ke.thead,
        ke.th = ke.td,
        le.option || (ke.optgroup = ke.option = [1, "<select multiple='multiple'>", "</select>"]);
        var je = /<|&#?\w+;/;
        function Ae(e, t, n, r, i) {
            for (var o, a, s, u, l, c, f = t.createDocumentFragment(), p = [], d = 0, h = e.length; d < h; d++)
                if ((o = e[d]) || 0 === o)
                    if ("object" === x(o))
                        ce.merge(p, o.nodeType ? [o] : o);
                    else if (je.test(o)) {
                        a = a || f.appendChild(t.createElement("div")),
                        s = (Te.exec(o) || ["", ""])[1].toLowerCase(),
                        u = ke[s] || ke._default,
                        a.innerHTML = u[1] + ce.htmlPrefilter(o) + u[2],
                        c = u[0];
                        while (c--)
                            a = a.lastChild;
                        ce.merge(p, a.childNodes),
                        (a = f.firstChild).textContent = ""
                    } else
                        p.push(t.createTextNode(o));
            f.textContent = "",
            d = 0;
            while (o = p[d++])
                if (r && -1 < ce.inArray(o, r))
                    i && i.push(o);
                else if (l = K(o),
                a = Se(f.appendChild(o), "script"),
                l && Ee(a),
                n) {
                    c = 0;
                    while (o = a[c++])
                        Ce.test(o.type || "") && n.push(o)
                }
            return f
        }
        var De = /^([^.]*)(?:\.(.+)|)/;
        function Ne() {
            return !0
        }
        function qe() {
            return !1
        }
        function Le(e, t, n, r, i, o) {
            var a, s;
            if ("object" == typeof t) {
                for (s in "string" != typeof n && (r = r || n,
                n = void 0),
                t)
                    Le(e, s, n, r, t[s], o);
                return e
            }
            if (null == r && null == i ? (i = n,
            r = n = void 0) : null == i && ("string" == typeof n ? (i = r,
            r = void 0) : (i = r,
            r = n,
            n = void 0)),
            !1 === i)
                i = qe;
            else if (!i)
                return e;
            return 1 === o && (a = i,
            (i = function(e) {
                return ce().off(e),
                a.apply(this, arguments)
            }
            ).guid = a.guid || (a.guid = ce.guid++)),
            e.each(function() {
                ce.event.add(this, t, i, r, n)
            })
        }
        function He(e, r, t) {
            t ? (_.set(e, r, !1),
            ce.event.add(e, r, {
                namespace: !1,
                handler: function(e) {
                    var t, n = _.get(this, r);
                    if (1 & e.isTrigger && this[r]) {
                        if (n)
                            (ce.event.special[r] || {}).delegateType && e.stopPropagation();
                        else if (n = ae.call(arguments),
                        _.set(this, r, n),
                        this[r](),
                        t = _.get(this, r),
                        _.set(this, r, !1),
                        n !== t)
                            return e.stopImmediatePropagation(),
                            e.preventDefault(),
                            t
                    } else
                        n && (_.set(this, r, ce.event.trigger(n[0], n.slice(1), this)),
                        e.stopPropagation(),
                        e.isImmediatePropagationStopped = Ne)
                }
            })) : void 0 === _.get(e, r) && ce.event.add(e, r, Ne)
        }
        ce.event = {
            global: {},
            add: function(t, e, n, r, i) {
                var o, a, s, u, l, c, f, p, d, h, g, v = _.get(t);
                if ($(t)) {
                    n.handler && (n = (o = n).handler,
                    i = o.selector),
                    i && ce.find.matchesSelector(J, i),
                    n.guid || (n.guid = ce.guid++),
                    (u = v.events) || (u = v.events = Object.create(null)),
                    (a = v.handle) || (a = v.handle = function(e) {
                        return "undefined" != typeof ce && ce.event.triggered !== e.type ? ce.event.dispatch.apply(t, arguments) : void 0
                    }
                    ),
                    l = (e = (e || "").match(D) || [""]).length;
                    while (l--)
                        d = g = (s = De.exec(e[l]) || [])[1],
                        h = (s[2] || "").split(".").sort(),
                        d && (f = ce.event.special[d] || {},
                        d = (i ? f.delegateType : f.bindType) || d,
                        f = ce.event.special[d] || {},
                        c = ce.extend({
                            type: d,
                            origType: g,
                            data: r,
                            handler: n,
                            guid: n.guid,
                            selector: i,
                            needsContext: i && ce.expr.match.needsContext.test(i),
                            namespace: h.join(".")
                        }, o),
                        (p = u[d]) || ((p = u[d] = []).delegateCount = 0,
                        f.setup && !1 !== f.setup.call(t, r, h, a) || t.addEventListener && t.addEventListener(d, a)),
                        f.add && (f.add.call(t, c),
                        c.handler.guid || (c.handler.guid = n.guid)),
                        i ? p.splice(p.delegateCount++, 0, c) : p.push(c),
                        ce.event.global[d] = !0)
                }
            },
            remove: function(e, t, n, r, i) {
                var o, a, s, u, l, c, f, p, d, h, g, v = _.hasData(e) && _.get(e);
                if (v && (u = v.events)) {
                    l = (t = (t || "").match(D) || [""]).length;
                    while (l--)
                        if (d = g = (s = De.exec(t[l]) || [])[1],
                        h = (s[2] || "").split(".").sort(),
                        d) {
                            f = ce.event.special[d] || {},
                            p = u[d = (r ? f.delegateType : f.bindType) || d] || [],
                            s = s[2] && new RegExp("(^|\\.)" + h.join("\\.(?:.*\\.|)") + "(\\.|$)"),
                            a = o = p.length;
                            while (o--)
                                c = p[o],
                                !i && g !== c.origType || n && n.guid !== c.guid || s && !s.test(c.namespace) || r && r !== c.selector && ("**" !== r || !c.selector) || (p.splice(o, 1),
                                c.selector && p.delegateCount--,
                                f.remove && f.remove.call(e, c));
                            a && !p.length && (f.teardown && !1 !== f.teardown.call(e, h, v.handle) || ce.removeEvent(e, d, v.handle),
                            delete u[d])
                        } else
                            for (d in u)
                                ce.event.remove(e, d + t[l], n, r, !0);
                    ce.isEmptyObject(u) && _.remove(e, "handle events")
                }
            },
            dispatch: function(e) {
                var t, n, r, i, o, a, s = new Array(arguments.length), u = ce.event.fix(e), l = (_.get(this, "events") || Object.create(null))[u.type] || [], c = ce.event.special[u.type] || {};
                for (s[0] = u,
                t = 1; t < arguments.length; t++)
                    s[t] = arguments[t];
                if (u.delegateTarget = this,
                !c.preDispatch || !1 !== c.preDispatch.call(this, u)) {
                    a = ce.event.handlers.call(this, u, l),
                    t = 0;
                    while ((i = a[t++]) && !u.isPropagationStopped()) {
                        u.currentTarget = i.elem,
                        n = 0;
                        while ((o = i.handlers[n++]) && !u.isImmediatePropagationStopped())
                            u.rnamespace && !1 !== o.namespace && !u.rnamespace.test(o.namespace) || (u.handleObj = o,
                            u.data = o.data,
                            void 0 !== (r = ((ce.event.special[o.origType] || {}).handle || o.handler).apply(i.elem, s)) && !1 === (u.result = r) && (u.preventDefault(),
                            u.stopPropagation()))
                    }
                    return c.postDispatch && c.postDispatch.call(this, u),
                    u.result
                }
            },
            handlers: function(e, t) {
                var n, r, i, o, a, s = [], u = t.delegateCount, l = e.target;
                if (u && l.nodeType && !("click" === e.type && 1 <= e.button))
                    for (; l !== this; l = l.parentNode || this)
                        if (1 === l.nodeType && ("click" !== e.type || !0 !== l.disabled)) {
                            for (o = [],
                            a = {},
                            n = 0; n < u; n++)
                                void 0 === a[i = (r = t[n]).selector + " "] && (a[i] = r.needsContext ? -1 < ce(i, this).index(l) : ce.find(i, this, null, [l]).length),
                                a[i] && o.push(r);
                            o.length && s.push({
                                elem: l,
                                handlers: o
                            })
                        }
                return l = this,
                u < t.length && s.push({
                    elem: l,
                    handlers: t.slice(u)
                }),
                s
            },
            addProp: function(t, e) {
                Object.defineProperty(ce.Event.prototype, t, {
                    enumerable: !0,
                    configurable: !0,
                    get: v(e) ? function() {
                        if (this.originalEvent)
                            return e(this.originalEvent)
                    }
                    : function() {
                        if (this.originalEvent)
                            return this.originalEvent[t]
                    }
                    ,
                    set: function(e) {
                        Object.defineProperty(this, t, {
                            enumerable: !0,
                            configurable: !0,
                            writable: !0,
                            value: e
                        })
                    }
                })
            },
            fix: function(e) {
                return e[ce.expando] ? e : new ce.Event(e)
            },
            special: {
                load: {
                    noBubble: !0
                },
                click: {
                    setup: function(e) {
                        var t = this || e;
                        return we.test(t.type) && t.click && fe(t, "input") && He(t, "click", !0),
                        !1
                    },
                    trigger: function(e) {
                        var t = this || e;
                        return we.test(t.type) && t.click && fe(t, "input") && He(t, "click"),
                        !0
                    },
                    _default: function(e) {
                        var t = e.target;
                        return we.test(t.type) && t.click && fe(t, "input") && _.get(t, "click") || fe(t, "a")
                    }
                },
                beforeunload: {
                    postDispatch: function(e) {
                        void 0 !== e.result && e.originalEvent && (e.originalEvent.returnValue = e.result)
                    }
                }
            }
        },
        ce.removeEvent = function(e, t, n) {
            e.removeEventListener && e.removeEventListener(t, n)
        }
        ,
        ce.Event = function(e, t) {
            if (!(this instanceof ce.Event))
                return new ce.Event(e,t);
            e && e.type ? (this.originalEvent = e,
            this.type = e.type,
            this.isDefaultPrevented = e.defaultPrevented || void 0 === e.defaultPrevented && !1 === e.returnValue ? Ne : qe,
            this.target = e.target && 3 === e.target.nodeType ? e.target.parentNode : e.target,
            this.currentTarget = e.currentTarget,
            this.relatedTarget = e.relatedTarget) : this.type = e,
            t && ce.extend(this, t),
            this.timeStamp = e && e.timeStamp || Date.now(),
            this[ce.expando] = !0
        }
        ,
        ce.Event.prototype = {
            constructor: ce.Event,
            isDefaultPrevented: qe,
            isPropagationStopped: qe,
            isImmediatePropagationStopped: qe,
            isSimulated: !1,
            preventDefault: function() {
                var e = this.originalEvent;
                this.isDefaultPrevented = Ne,
                e && !this.isSimulated && e.preventDefault()
            },
            stopPropagation: function() {
                var e = this.originalEvent;
                this.isPropagationStopped = Ne,
                e && !this.isSimulated && e.stopPropagation()
            },
            stopImmediatePropagation: function() {
                var e = this.originalEvent;
                this.isImmediatePropagationStopped = Ne,
                e && !this.isSimulated && e.stopImmediatePropagation(),
                this.stopPropagation()
            }
        },
        ce.each({
            altKey: !0,
            bubbles: !0,
            cancelable: !0,
            changedTouches: !0,
            ctrlKey: !0,
            detail: !0,
            eventPhase: !0,
            metaKey: !0,
            pageX: !0,
            pageY: !0,
            shiftKey: !0,
            view: !0,
            "char": !0,
            code: !0,
            charCode: !0,
            key: !0,
            keyCode: !0,
            button: !0,
            buttons: !0,
            clientX: !0,
            clientY: !0,
            offsetX: !0,
            offsetY: !0,
            pointerId: !0,
            pointerType: !0,
            screenX: !0,
            screenY: !0,
            targetTouches: !0,
            toElement: !0,
            touches: !0,
            which: !0
        }, ce.event.addProp),
        ce.each({
            focus: "focusin",
            blur: "focusout"
        }, function(r, i) {
            function o(e) {
                if (C.documentMode) {
                    var t = _.get(this, "handle")
                      , n = ce.event.fix(e);
                    n.type = "focusin" === e.type ? "focus" : "blur",
                    n.isSimulated = !0,
                    t(e),
                    n.target === n.currentTarget && t(n)
                } else
                    ce.event.simulate(i, e.target, ce.event.fix(e))
            }
            ce.event.special[r] = {
                setup: function() {
                    var e;
                    if (He(this, r, !0),
                    !C.documentMode)
                        return !1;
                    (e = _.get(this, i)) || this.addEventListener(i, o),
                    _.set(this, i, (e || 0) + 1)
                },
                trigger: function() {
                    return He(this, r),
                    !0
                },
                teardown: function() {
                    var e;
                    if (!C.documentMode)
                        return !1;
                    (e = _.get(this, i) - 1) ? _.set(this, i, e) : (this.removeEventListener(i, o),
                    _.remove(this, i))
                },
                _default: function(e) {
                    return _.get(e.target, r)
                },
                delegateType: i
            },
            ce.event.special[i] = {
                setup: function() {
                    var e = this.ownerDocument || this.document || this
                      , t = C.documentMode ? this : e
                      , n = _.get(t, i);
                    n || (C.documentMode ? this.addEventListener(i, o) : e.addEventListener(r, o, !0)),
                    _.set(t, i, (n || 0) + 1)
                },
                teardown: function() {
                    var e = this.ownerDocument || this.document || this
                      , t = C.documentMode ? this : e
                      , n = _.get(t, i) - 1;
                    n ? _.set(t, i, n) : (C.documentMode ? this.removeEventListener(i, o) : e.removeEventListener(r, o, !0),
                    _.remove(t, i))
                }
            }
        }),
        ce.each({
            mouseenter: "mouseover",
            mouseleave: "mouseout",
            pointerenter: "pointerover",
            pointerleave: "pointerout"
        }, function(e, i) {
            ce.event.special[e] = {
                delegateType: i,
                bindType: i,
                handle: function(e) {
                    var t, n = e.relatedTarget, r = e.handleObj;
                    return n && (n === this || ce.contains(this, n)) || (e.type = r.origType,
                    t = r.handler.apply(this, arguments),
                    e.type = i),
                    t
                }
            }
        }),
        ce.fn.extend({
            on: function(e, t, n, r) {
                return Le(this, e, t, n, r)
            },
            one: function(e, t, n, r) {
                return Le(this, e, t, n, r, 1)
            },
            off: function(e, t, n) {
                var r, i;
                if (e && e.preventDefault && e.handleObj)
                    return r = e.handleObj,
                    ce(e.delegateTarget).off(r.namespace ? r.origType + "." + r.namespace : r.origType, r.selector, r.handler),
                    this;
                if ("object" == typeof e) {
                    for (i in e)
                        this.off(i, t, e[i]);
                    return this
                }
                return !1 !== t && "function" != typeof t || (n = t,
                t = void 0),
                !1 === n && (n = qe),
                this.each(function() {
                    ce.event.remove(this, e, n, t)
                })
            }
        });
        var Oe = /<script|<style|<link/i
          , Pe = /checked\s*(?:[^=]|=\s*.checked.)/i
          , Me = /^\s*<!\[CDATA\[|\]\]>\s*$/g;
        function Re(e, t) {
            return fe(e, "table") && fe(11 !== t.nodeType ? t : t.firstChild, "tr") && ce(e).children("tbody")[0] || e
        }
        function Ie(e) {
            return e.type = (null !== e.getAttribute("type")) + "/" + e.type,
            e
        }
        function We(e) {
            return "true/" === (e.type || "").slice(0, 5) ? e.type = e.type.slice(5) : e.removeAttribute("type"),
            e
        }
        function Fe(e, t) {
            var n, r, i, o, a, s;
            if (1 === t.nodeType) {
                if (_.hasData(e) && (s = _.get(e).events))
                    for (i in _.remove(t, "handle events"),
                    s)
                        for (n = 0,
                        r = s[i].length; n < r; n++)
                            ce.event.add(t, i, s[i][n]);
                z.hasData(e) && (o = z.access(e),
                a = ce.extend({}, o),
                z.set(t, a))
            }
        }
        function $e(n, r, i, o) {
            r = g(r);
            var e, t, a, s, u, l, c = 0, f = n.length, p = f - 1, d = r[0], h = v(d);
            if (h || 1 < f && "string" == typeof d && !le.checkClone && Pe.test(d))
                return n.each(function(e) {
                    var t = n.eq(e);
                    h && (r[0] = d.call(this, e, t.html())),
                    $e(t, r, i, o)
                });
            if (f && (t = (e = Ae(r, n[0].ownerDocument, !1, n, o)).firstChild,
            1 === e.childNodes.length && (e = t),
            t || o)) {
                for (s = (a = ce.map(Se(e, "script"), Ie)).length; c < f; c++)
                    u = e,
                    c !== p && (u = ce.clone(u, !0, !0),
                    s && ce.merge(a, Se(u, "script"))),
                    i.call(n[c], u, c);
                if (s)
                    for (l = a[a.length - 1].ownerDocument,
                    ce.map(a, We),
                    c = 0; c < s; c++)
                        u = a[c],
                        Ce.test(u.type || "") && !_.access(u, "globalEval") && ce.contains(l, u) && (u.src && "module" !== (u.type || "").toLowerCase() ? ce._evalUrl && !u.noModule && ce._evalUrl(u.src, {
                            nonce: u.nonce || u.getAttribute("nonce")
                        }, l) : m(u.textContent.replace(Me, ""), u, l))
            }
            return n
        }
        function Be(e, t, n) {
            for (var r, i = t ? ce.filter(t, e) : e, o = 0; null != (r = i[o]); o++)
                n || 1 !== r.nodeType || ce.cleanData(Se(r)),
                r.parentNode && (n && K(r) && Ee(Se(r, "script")),
                r.parentNode.removeChild(r));
            return e
        }
        ce.extend({
            htmlPrefilter: function(e) {
                return e
            },
            clone: function(e, t, n) {
                var r, i, o, a, s, u, l, c = e.cloneNode(!0), f = K(e);
                if (!(le.noCloneChecked || 1 !== e.nodeType && 11 !== e.nodeType || ce.isXMLDoc(e)))
                    for (a = Se(c),
                    r = 0,
                    i = (o = Se(e)).length; r < i; r++)
                        s = o[r],
                        u = a[r],
                        void 0,
                        "input" === (l = u.nodeName.toLowerCase()) && we.test(s.type) ? u.checked = s.checked : "input" !== l && "textarea" !== l || (u.defaultValue = s.defaultValue);
                if (t)
                    if (n)
                        for (o = o || Se(e),
                        a = a || Se(c),
                        r = 0,
                        i = o.length; r < i; r++)
                            Fe(o[r], a[r]);
                    else
                        Fe(e, c);
                return 0 < (a = Se(c, "script")).length && Ee(a, !f && Se(e, "script")),
                c
            },
            cleanData: function(e) {
                for (var t, n, r, i = ce.event.special, o = 0; void 0 !== (n = e[o]); o++)
                    if ($(n)) {
                        if (t = n[_.expando]) {
                            if (t.events)
                                for (r in t.events)
                                    i[r] ? ce.event.remove(n, r) : ce.removeEvent(n, r, t.handle);
                            n[_.expando] = void 0
                        }
                        n[z.expando] && (n[z.expando] = void 0)
                    }
            }
        }),
        ce.fn.extend({
            detach: function(e) {
                return Be(this, e, !0)
            },
            remove: function(e) {
                return Be(this, e)
            },
            text: function(e) {
                return M(this, function(e) {
                    return void 0 === e ? ce.text(this) : this.empty().each(function() {
                        1 !== this.nodeType && 11 !== this.nodeType && 9 !== this.nodeType || (this.textContent = e)
                    })
                }, null, e, arguments.length)
            },
            append: function() {
                return $e(this, arguments, function(e) {
                    1 !== this.nodeType && 11 !== this.nodeType && 9 !== this.nodeType || Re(this, e).appendChild(e)
                })
            },
            prepend: function() {
                return $e(this, arguments, function(e) {
                    if (1 === this.nodeType || 11 === this.nodeType || 9 === this.nodeType) {
                        var t = Re(this, e);
                        t.insertBefore(e, t.firstChild)
                    }
                })
            },
            before: function() {
                return $e(this, arguments, function(e) {
                    this.parentNode && this.parentNode.insertBefore(e, this)
                })
            },
            after: function() {
                return $e(this, arguments, function(e) {
                    this.parentNode && this.parentNode.insertBefore(e, this.nextSibling)
                })
            },
            empty: function() {
                for (var e, t = 0; null != (e = this[t]); t++)
                    1 === e.nodeType && (ce.cleanData(Se(e, !1)),
                    e.textContent = "");
                return this
            },
            clone: function(e, t) {
                return e = null != e && e,
                t = null == t ? e : t,
                this.map(function() {
                    return ce.clone(this, e, t)
                })
            },
            html: function(e) {
                return M(this, function(e) {
                    var t = this[0] || {}
                      , n = 0
                      , r = this.length;
                    if (void 0 === e && 1 === t.nodeType)
                        return t.innerHTML;
                    if ("string" == typeof e && !Oe.test(e) && !ke[(Te.exec(e) || ["", ""])[1].toLowerCase()]) {
                        e = ce.htmlPrefilter(e);
                        try {
                            for (; n < r; n++)
                                1 === (t = this[n] || {}).nodeType && (ce.cleanData(Se(t, !1)),
                                t.innerHTML = e);
                            t = 0
                        } catch (e) {}
                    }
                    t && this.empty().append(e)
                }, null, e, arguments.length)
            },
            replaceWith: function() {
                var n = [];
                return $e(this, arguments, function(e) {
                    var t = this.parentNode;
                    ce.inArray(this, n) < 0 && (ce.cleanData(Se(this)),
                    t && t.replaceChild(e, this))
                }, n)
            }
        }),
        ce.each({
            appendTo: "append",
            prependTo: "prepend",
            insertBefore: "before",
            insertAfter: "after",
            replaceAll: "replaceWith"
        }, function(e, a) {
            ce.fn[e] = function(e) {
                for (var t, n = [], r = ce(e), i = r.length - 1, o = 0; o <= i; o++)
                    t = o === i ? this : this.clone(!0),
                    ce(r[o])[a](t),
                    s.apply(n, t.get());
                return this.pushStack(n)
            }
        });
        var _e = new RegExp("^(" + G + ")(?!px)[a-z%]+$","i")
          , ze = /^--/
          , Xe = function(e) {
            var t = e.ownerDocument.defaultView;
            return t && t.opener || (t = ie),
            t.getComputedStyle(e)
        }
          , Ue = function(e, t, n) {
            var r, i, o = {};
            for (i in t)
                o[i] = e.style[i],
                e.style[i] = t[i];
            for (i in r = n.call(e),
            t)
                e.style[i] = o[i];
            return r
        }
          , Ve = new RegExp(Q.join("|"),"i");
        function Ge(e, t, n) {
            var r, i, o, a, s = ze.test(t), u = e.style;
            return (n = n || Xe(e)) && (a = n.getPropertyValue(t) || n[t],
            s && a && (a = a.replace(ve, "$1") || void 0),
            "" !== a || K(e) || (a = ce.style(e, t)),
            !le.pixelBoxStyles() && _e.test(a) && Ve.test(t) && (r = u.width,
            i = u.minWidth,
            o = u.maxWidth,
            u.minWidth = u.maxWidth = u.width = a,
            a = n.width,
            u.width = r,
            u.minWidth = i,
            u.maxWidth = o)),
            void 0 !== a ? a + "" : a
        }
        function Ye(e, t) {
            return {
                get: function() {
                    if (!e())
                        return (this.get = t).apply(this, arguments);
                    delete this.get
                }
            }
        }
        !function() {
            function e() {
                if (l) {
                    u.style.cssText = "position:absolute;left:-11111px;width:60px;margin-top:1px;padding:0;border:0",
                    l.style.cssText = "position:relative;display:block;box-sizing:border-box;overflow:scroll;margin:auto;border:1px;padding:1px;width:60%;top:1%",
                    J.appendChild(u).appendChild(l);
                    var e = ie.getComputedStyle(l);
                    n = "1%" !== e.top,
                    s = 12 === t(e.marginLeft),
                    l.style.right = "60%",
                    o = 36 === t(e.right),
                    r = 36 === t(e.width),
                    l.style.position = "absolute",
                    i = 12 === t(l.offsetWidth / 3),
                    J.removeChild(u),
                    l = null
                }
            }
            function t(e) {
                return Math.round(parseFloat(e))
            }
            var n, r, i, o, a, s, u = C.createElement("div"), l = C.createElement("div");
            l.style && (l.style.backgroundClip = "content-box",
            l.cloneNode(!0).style.backgroundClip = "",
            le.clearCloneStyle = "content-box" === l.style.backgroundClip,
            ce.extend(le, {
                boxSizingReliable: function() {
                    return e(),
                    r
                },
                pixelBoxStyles: function() {
                    return e(),
                    o
                },
                pixelPosition: function() {
                    return e(),
                    n
                },
                reliableMarginLeft: function() {
                    return e(),
                    s
                },
                scrollboxSize: function() {
                    return e(),
                    i
                },
                reliableTrDimensions: function() {
                    var e, t, n, r;
                    return null == a && (e = C.createElement("table"),
                    t = C.createElement("tr"),
                    n = C.createElement("div"),
                    e.style.cssText = "position:absolute;left:-11111px;border-collapse:separate",
                    t.style.cssText = "box-sizing:content-box;border:1px solid",
                    t.style.height = "1px",
                    n.style.height = "9px",
                    n.style.display = "block",
                    J.appendChild(e).appendChild(t).appendChild(n),
                    r = ie.getComputedStyle(t),
                    a = parseInt(r.height, 10) + parseInt(r.borderTopWidth, 10) + parseInt(r.borderBottomWidth, 10) === t.offsetHeight,
                    J.removeChild(e)),
                    a
                }
            }))
        }();
        var Qe = ["Webkit", "Moz", "ms"]
          , Je = C.createElement("div").style
          , Ke = {};
        function Ze(e) {
            var t = ce.cssProps[e] || Ke[e];
            return t || (e in Je ? e : Ke[e] = function(e) {
                var t = e[0].toUpperCase() + e.slice(1)
                  , n = Qe.length;
                while (n--)
                    if ((e = Qe[n] + t)in Je)
                        return e
            }(e) || e)
        }
        var et = /^(none|table(?!-c[ea]).+)/
          , tt = {
            position: "absolute",
            visibility: "hidden",
            display: "block"
        }
          , nt = {
            letterSpacing: "0",
            fontWeight: "400"
        };
        function rt(e, t, n) {
            var r = Y.exec(t);
            return r ? Math.max(0, r[2] - (n || 0)) + (r[3] || "px") : t
        }
        function it(e, t, n, r, i, o) {
            var a = "width" === t ? 1 : 0
              , s = 0
              , u = 0
              , l = 0;
            if (n === (r ? "border" : "content"))
                return 0;
            for (; a < 4; a += 2)
                "margin" === n && (l += ce.css(e, n + Q[a], !0, i)),
                r ? ("content" === n && (u -= ce.css(e, "padding" + Q[a], !0, i)),
                "margin" !== n && (u -= ce.css(e, "border" + Q[a] + "Width", !0, i))) : (u += ce.css(e, "padding" + Q[a], !0, i),
                "padding" !== n ? u += ce.css(e, "border" + Q[a] + "Width", !0, i) : s += ce.css(e, "border" + Q[a] + "Width", !0, i));
            return !r && 0 <= o && (u += Math.max(0, Math.ceil(e["offset" + t[0].toUpperCase() + t.slice(1)] - o - u - s - .5)) || 0),
            u + l
        }
        function ot(e, t, n) {
            var r = Xe(e)
              , i = (!le.boxSizingReliable() || n) && "border-box" === ce.css(e, "boxSizing", !1, r)
              , o = i
              , a = Ge(e, t, r)
              , s = "offset" + t[0].toUpperCase() + t.slice(1);
            if (_e.test(a)) {
                if (!n)
                    return a;
                a = "auto"
            }
            return (!le.boxSizingReliable() && i || !le.reliableTrDimensions() && fe(e, "tr") || "auto" === a || !parseFloat(a) && "inline" === ce.css(e, "display", !1, r)) && e.getClientRects().length && (i = "border-box" === ce.css(e, "boxSizing", !1, r),
            (o = s in e) && (a = e[s])),
            (a = parseFloat(a) || 0) + it(e, t, n || (i ? "border" : "content"), o, r, a) + "px"
        }
        function at(e, t, n, r, i) {
            return new at.prototype.init(e,t,n,r,i)
        }
        ce.extend({
            cssHooks: {
                opacity: {
                    get: function(e, t) {
                        if (t) {
                            var n = Ge(e, "opacity");
                            return "" === n ? "1" : n
                        }
                    }
                }
            },
            cssNumber: {
                animationIterationCount: !0,
                aspectRatio: !0,
                borderImageSlice: !0,
                columnCount: !0,
                flexGrow: !0,
                flexShrink: !0,
                fontWeight: !0,
                gridArea: !0,
                gridColumn: !0,
                gridColumnEnd: !0,
                gridColumnStart: !0,
                gridRow: !0,
                gridRowEnd: !0,
                gridRowStart: !0,
                lineHeight: !0,
                opacity: !0,
                order: !0,
                orphans: !0,
                scale: !0,
                widows: !0,
                zIndex: !0,
                zoom: !0,
                fillOpacity: !0,
                floodOpacity: !0,
                stopOpacity: !0,
                strokeMiterlimit: !0,
                strokeOpacity: !0
            },
            cssProps: {},
            style: function(e, t, n, r) {
                if (e && 3 !== e.nodeType && 8 !== e.nodeType && e.style) {
                    var i, o, a, s = F(t), u = ze.test(t), l = e.style;
                    if (u || (t = Ze(s)),
                    a = ce.cssHooks[t] || ce.cssHooks[s],
                    void 0 === n)
                        return a && "get"in a && void 0 !== (i = a.get(e, !1, r)) ? i : l[t];
                    "string" === (o = typeof n) && (i = Y.exec(n)) && i[1] && (n = te(e, t, i),
                    o = "number"),
                    null != n && n == n && ("number" !== o || u || (n += i && i[3] || (ce.cssNumber[s] ? "" : "px")),
                    le.clearCloneStyle || "" !== n || 0 !== t.indexOf("background") || (l[t] = "inherit"),
                    a && "set"in a && void 0 === (n = a.set(e, n, r)) || (u ? l.setProperty(t, n) : l[t] = n))
                }
            },
            css: function(e, t, n, r) {
                var i, o, a, s = F(t);
                return ze.test(t) || (t = Ze(s)),
                (a = ce.cssHooks[t] || ce.cssHooks[s]) && "get"in a && (i = a.get(e, !0, n)),
                void 0 === i && (i = Ge(e, t, r)),
                "normal" === i && t in nt && (i = nt[t]),
                "" === n || n ? (o = parseFloat(i),
                !0 === n || isFinite(o) ? o || 0 : i) : i
            }
        }),
        ce.each(["height", "width"], function(e, u) {
            ce.cssHooks[u] = {
                get: function(e, t, n) {
                    if (t)
                        return !et.test(ce.css(e, "display")) || e.getClientRects().length && e.getBoundingClientRect().width ? ot(e, u, n) : Ue(e, tt, function() {
                            return ot(e, u, n)
                        })
                },
                set: function(e, t, n) {
                    var r, i = Xe(e), o = !le.scrollboxSize() && "absolute" === i.position, a = (o || n) && "border-box" === ce.css(e, "boxSizing", !1, i), s = n ? it(e, u, n, a, i) : 0;
                    return a && o && (s -= Math.ceil(e["offset" + u[0].toUpperCase() + u.slice(1)] - parseFloat(i[u]) - it(e, u, "border", !1, i) - .5)),
                    s && (r = Y.exec(t)) && "px" !== (r[3] || "px") && (e.style[u] = t,
                    t = ce.css(e, u)),
                    rt(0, t, s)
                }
            }
        }),
        ce.cssHooks.marginLeft = Ye(le.reliableMarginLeft, function(e, t) {
            if (t)
                return (parseFloat(Ge(e, "marginLeft")) || e.getBoundingClientRect().left - Ue(e, {
                    marginLeft: 0
                }, function() {
                    return e.getBoundingClientRect().left
                })) + "px"
        }),
        ce.each({
            margin: "",
            padding: "",
            border: "Width"
        }, function(i, o) {
            ce.cssHooks[i + o] = {
                expand: function(e) {
                    for (var t = 0, n = {}, r = "string" == typeof e ? e.split(" ") : [e]; t < 4; t++)
                        n[i + Q[t] + o] = r[t] || r[t - 2] || r[0];
                    return n
                }
            },
            "margin" !== i && (ce.cssHooks[i + o].set = rt)
        }),
        ce.fn.extend({
            css: function(e, t) {
                return M(this, function(e, t, n) {
                    var r, i, o = {}, a = 0;
                    if (Array.isArray(t)) {
                        for (r = Xe(e),
                        i = t.length; a < i; a++)
                            o[t[a]] = ce.css(e, t[a], !1, r);
                        return o
                    }
                    return void 0 !== n ? ce.style(e, t, n) : ce.css(e, t)
                }, e, t, 1 < arguments.length)
            }
        }),
        ((ce.Tween = at).prototype = {
            constructor: at,
            init: function(e, t, n, r, i, o) {
                this.elem = e,
                this.prop = n,
                this.easing = i || ce.easing._default,
                this.options = t,
                this.start = this.now = this.cur(),
                this.end = r,
                this.unit = o || (ce.cssNumber[n] ? "" : "px")
            },
            cur: function() {
                var e = at.propHooks[this.prop];
                return e && e.get ? e.get(this) : at.propHooks._default.get(this)
            },
            run: function(e) {
                var t, n = at.propHooks[this.prop];
                return this.options.duration ? this.pos = t = ce.easing[this.easing](e, this.options.duration * e, 0, 1, this.options.duration) : this.pos = t = e,
                this.now = (this.end - this.start) * t + this.start,
                this.options.step && this.options.step.call(this.elem, this.now, this),
                n && n.set ? n.set(this) : at.propHooks._default.set(this),
                this
            }
        }).init.prototype = at.prototype,
        (at.propHooks = {
            _default: {
                get: function(e) {
                    var t;
                    return 1 !== e.elem.nodeType || null != e.elem[e.prop] && null == e.elem.style[e.prop] ? e.elem[e.prop] : (t = ce.css(e.elem, e.prop, "")) && "auto" !== t ? t : 0
                },
                set: function(e) {
                    ce.fx.step[e.prop] ? ce.fx.step[e.prop](e) : 1 !== e.elem.nodeType || !ce.cssHooks[e.prop] && null == e.elem.style[Ze(e.prop)] ? e.elem[e.prop] = e.now : ce.style(e.elem, e.prop, e.now + e.unit)
                }
            }
        }).scrollTop = at.propHooks.scrollLeft = {
            set: function(e) {
                e.elem.nodeType && e.elem.parentNode && (e.elem[e.prop] = e.now)
            }
        },
        ce.easing = {
            linear: function(e) {
                return e
            },
            swing: function(e) {
                return .5 - Math.cos(e * Math.PI) / 2
            },
            _default: "swing"
        },
        ce.fx = at.prototype.init,
        ce.fx.step = {};
        var st, ut, lt, ct, ft = /^(?:toggle|show|hide)$/, pt = /queueHooks$/;
        function dt() {
            ut && (!1 === C.hidden && ie.requestAnimationFrame ? ie.requestAnimationFrame(dt) : ie.setTimeout(dt, ce.fx.interval),
            ce.fx.tick())
        }
        function ht() {
            return ie.setTimeout(function() {
                st = void 0
            }),
            st = Date.now()
        }
        function gt(e, t) {
            var n, r = 0, i = {
                height: e
            };
            for (t = t ? 1 : 0; r < 4; r += 2 - t)
                i["margin" + (n = Q[r])] = i["padding" + n] = e;
            return t && (i.opacity = i.width = e),
            i
        }
        function vt(e, t, n) {
            for (var r, i = (yt.tweeners[t] || []).concat(yt.tweeners["*"]), o = 0, a = i.length; o < a; o++)
                if (r = i[o].call(n, t, e))
                    return r
        }
        function yt(o, e, t) {
            var n, a, r = 0, i = yt.prefilters.length, s = ce.Deferred().always(function() {
                delete u.elem
            }), u = function() {
                if (a)
                    return !1;
                for (var e = st || ht(), t = Math.max(0, l.startTime + l.duration - e), n = 1 - (t / l.duration || 0), r = 0, i = l.tweens.length; r < i; r++)
                    l.tweens[r].run(n);
                return s.notifyWith(o, [l, n, t]),
                n < 1 && i ? t : (i || s.notifyWith(o, [l, 1, 0]),
                s.resolveWith(o, [l]),
                !1)
            }, l = s.promise({
                elem: o,
                props: ce.extend({}, e),
                opts: ce.extend(!0, {
                    specialEasing: {},
                    easing: ce.easing._default
                }, t),
                originalProperties: e,
                originalOptions: t,
                startTime: st || ht(),
                duration: t.duration,
                tweens: [],
                createTween: function(e, t) {
                    var n = ce.Tween(o, l.opts, e, t, l.opts.specialEasing[e] || l.opts.easing);
                    return l.tweens.push(n),
                    n
                },
                stop: function(e) {
                    var t = 0
                      , n = e ? l.tweens.length : 0;
                    if (a)
                        return this;
                    for (a = !0; t < n; t++)
                        l.tweens[t].run(1);
                    return e ? (s.notifyWith(o, [l, 1, 0]),
                    s.resolveWith(o, [l, e])) : s.rejectWith(o, [l, e]),
                    this
                }
            }), c = l.props;
            for (!function(e, t) {
                var n, r, i, o, a;
                for (n in e)
                    if (i = t[r = F(n)],
                    o = e[n],
                    Array.isArray(o) && (i = o[1],
                    o = e[n] = o[0]),
                    n !== r && (e[r] = o,
                    delete e[n]),
                    (a = ce.cssHooks[r]) && "expand"in a)
                        for (n in o = a.expand(o),
                        delete e[r],
                        o)
                            n in e || (e[n] = o[n],
                            t[n] = i);
                    else
                        t[r] = i
            }(c, l.opts.specialEasing); r < i; r++)
                if (n = yt.prefilters[r].call(l, o, c, l.opts))
                    return v(n.stop) && (ce._queueHooks(l.elem, l.opts.queue).stop = n.stop.bind(n)),
                    n;
            return ce.map(c, vt, l),
            v(l.opts.start) && l.opts.start.call(o, l),
            l.progress(l.opts.progress).done(l.opts.done, l.opts.complete).fail(l.opts.fail).always(l.opts.always),
            ce.fx.timer(ce.extend(u, {
                elem: o,
                anim: l,
                queue: l.opts.queue
            })),
            l
        }
        ce.Animation = ce.extend(yt, {
            tweeners: {
                "*": [function(e, t) {
                    var n = this.createTween(e, t);
                    return te(n.elem, e, Y.exec(t), n),
                    n
                }
                ]
            },
            tweener: function(e, t) {
                v(e) ? (t = e,
                e = ["*"]) : e = e.match(D);
                for (var n, r = 0, i = e.length; r < i; r++)
                    n = e[r],
                    yt.tweeners[n] = yt.tweeners[n] || [],
                    yt.tweeners[n].unshift(t)
            },
            prefilters: [function(e, t, n) {
                var r, i, o, a, s, u, l, c, f = "width"in t || "height"in t, p = this, d = {}, h = e.style, g = e.nodeType && ee(e), v = _.get(e, "fxshow");
                for (r in n.queue || (null == (a = ce._queueHooks(e, "fx")).unqueued && (a.unqueued = 0,
                s = a.empty.fire,
                a.empty.fire = function() {
                    a.unqueued || s()
                }
                ),
                a.unqueued++,
                p.always(function() {
                    p.always(function() {
                        a.unqueued--,
                        ce.queue(e, "fx").length || a.empty.fire()
                    })
                })),
                t)
                    if (i = t[r],
                    ft.test(i)) {
                        if (delete t[r],
                        o = o || "toggle" === i,
                        i === (g ? "hide" : "show")) {
                            if ("show" !== i || !v || void 0 === v[r])
                                continue;
                            g = !0
                        }
                        d[r] = v && v[r] || ce.style(e, r)
                    }
                if ((u = !ce.isEmptyObject(t)) || !ce.isEmptyObject(d))
                    for (r in f && 1 === e.nodeType && (n.overflow = [h.overflow, h.overflowX, h.overflowY],
                    null == (l = v && v.display) && (l = _.get(e, "display")),
                    "none" === (c = ce.css(e, "display")) && (l ? c = l : (re([e], !0),
                    l = e.style.display || l,
                    c = ce.css(e, "display"),
                    re([e]))),
                    ("inline" === c || "inline-block" === c && null != l) && "none" === ce.css(e, "float") && (u || (p.done(function() {
                        h.display = l
                    }),
                    null == l && (c = h.display,
                    l = "none" === c ? "" : c)),
                    h.display = "inline-block")),
                    n.overflow && (h.overflow = "hidden",
                    p.always(function() {
                        h.overflow = n.overflow[0],
                        h.overflowX = n.overflow[1],
                        h.overflowY = n.overflow[2]
                    })),
                    u = !1,
                    d)
                        u || (v ? "hidden"in v && (g = v.hidden) : v = _.access(e, "fxshow", {
                            display: l
                        }),
                        o && (v.hidden = !g),
                        g && re([e], !0),
                        p.done(function() {
                            for (r in g || re([e]),
                            _.remove(e, "fxshow"),
                            d)
                                ce.style(e, r, d[r])
                        })),
                        u = vt(g ? v[r] : 0, r, p),
                        r in v || (v[r] = u.start,
                        g && (u.end = u.start,
                        u.start = 0))
            }
            ],
            prefilter: function(e, t) {
                t ? yt.prefilters.unshift(e) : yt.prefilters.push(e)
            }
        }),
        ce.speed = function(e, t, n) {
            var r = e && "object" == typeof e ? ce.extend({}, e) : {
                complete: n || !n && t || v(e) && e,
                duration: e,
                easing: n && t || t && !v(t) && t
            };
            return ce.fx.off ? r.duration = 0 : "number" != typeof r.duration && (r.duration in ce.fx.speeds ? r.duration = ce.fx.speeds[r.duration] : r.duration = ce.fx.speeds._default),
            null != r.queue && !0 !== r.queue || (r.queue = "fx"),
            r.old = r.complete,
            r.complete = function() {
                v(r.old) && r.old.call(this),
                r.queue && ce.dequeue(this, r.queue)
            }
            ,
            r
        }
        ,
        ce.fn.extend({
            fadeTo: function(e, t, n, r) {
                return this.filter(ee).css("opacity", 0).show().end().animate({
                    opacity: t
                }, e, n, r)
            },
            animate: function(t, e, n, r) {
                var i = ce.isEmptyObject(t)
                  , o = ce.speed(e, n, r)
                  , a = function() {
                    var e = yt(this, ce.extend({}, t), o);
                    (i || _.get(this, "finish")) && e.stop(!0)
                };
                return a.finish = a,
                i || !1 === o.queue ? this.each(a) : this.queue(o.queue, a)
            },
            stop: function(i, e, o) {
                var a = function(e) {
                    var t = e.stop;
                    delete e.stop,
                    t(o)
                };
                return "string" != typeof i && (o = e,
                e = i,
                i = void 0),
                e && this.queue(i || "fx", []),
                this.each(function() {
                    var e = !0
                      , t = null != i && i + "queueHooks"
                      , n = ce.timers
                      , r = _.get(this);
                    if (t)
                        r[t] && r[t].stop && a(r[t]);
                    else
                        for (t in r)
                            r[t] && r[t].stop && pt.test(t) && a(r[t]);
                    for (t = n.length; t--; )
                        n[t].elem !== this || null != i && n[t].queue !== i || (n[t].anim.stop(o),
                        e = !1,
                        n.splice(t, 1));
                    !e && o || ce.dequeue(this, i)
                })
            },
            finish: function(a) {
                return !1 !== a && (a = a || "fx"),
                this.each(function() {
                    var e, t = _.get(this), n = t[a + "queue"], r = t[a + "queueHooks"], i = ce.timers, o = n ? n.length : 0;
                    for (t.finish = !0,
                    ce.queue(this, a, []),
                    r && r.stop && r.stop.call(this, !0),
                    e = i.length; e--; )
                        i[e].elem === this && i[e].queue === a && (i[e].anim.stop(!0),
                        i.splice(e, 1));
                    for (e = 0; e < o; e++)
                        n[e] && n[e].finish && n[e].finish.call(this);
                    delete t.finish
                })
            }
        }),
        ce.each(["toggle", "show", "hide"], function(e, r) {
            var i = ce.fn[r];
            ce.fn[r] = function(e, t, n) {
                return null == e || "boolean" == typeof e ? i.apply(this, arguments) : this.animate(gt(r, !0), e, t, n)
            }
        }),
        ce.each({
            slideDown: gt("show"),
            slideUp: gt("hide"),
            slideToggle: gt("toggle"),
            fadeIn: {
                opacity: "show"
            },
            fadeOut: {
                opacity: "hide"
            },
            fadeToggle: {
                opacity: "toggle"
            }
        }, function(e, r) {
            ce.fn[e] = function(e, t, n) {
                return this.animate(r, e, t, n)
            }
        }),
        ce.timers = [],
        ce.fx.tick = function() {
            var e, t = 0, n = ce.timers;
            for (st = Date.now(); t < n.length; t++)
                (e = n[t])() || n[t] !== e || n.splice(t--, 1);
            n.length || ce.fx.stop(),
            st = void 0
        }
        ,
        ce.fx.timer = function(e) {
            ce.timers.push(e),
            ce.fx.start()
        }
        ,
        ce.fx.interval = 13,
        ce.fx.start = function() {
            ut || (ut = !0,
            dt())
        }
        ,
        ce.fx.stop = function() {
            ut = null
        }
        ,
        ce.fx.speeds = {
            slow: 600,
            fast: 200,
            _default: 400
        },
        ce.fn.delay = function(r, e) {
            return r = ce.fx && ce.fx.speeds[r] || r,
            e = e || "fx",
            this.queue(e, function(e, t) {
                var n = ie.setTimeout(e, r);
                t.stop = function() {
                    ie.clearTimeout(n)
                }
            })
        }
        ,
        lt = C.createElement("input"),
        ct = C.createElement("select").appendChild(C.createElement("option")),
        lt.type = "checkbox",
        le.checkOn = "" !== lt.value,
        le.optSelected = ct.selected,
        (lt = C.createElement("input")).value = "t",
        lt.type = "radio",
        le.radioValue = "t" === lt.value;
        var mt, xt = ce.expr.attrHandle;
        ce.fn.extend({
            attr: function(e, t) {
                return M(this, ce.attr, e, t, 1 < arguments.length)
            },
            removeAttr: function(e) {
                return this.each(function() {
                    ce.removeAttr(this, e)
                })
            }
        }),
        ce.extend({
            attr: function(e, t, n) {
                var r, i, o = e.nodeType;
                if (3 !== o && 8 !== o && 2 !== o)
                    return "undefined" == typeof e.getAttribute ? ce.prop(e, t, n) : (1 === o && ce.isXMLDoc(e) || (i = ce.attrHooks[t.toLowerCase()] || (ce.expr.match.bool.test(t) ? mt : void 0)),
                    void 0 !== n ? null === n ? void ce.removeAttr(e, t) : i && "set"in i && void 0 !== (r = i.set(e, n, t)) ? r : (e.setAttribute(t, n + ""),
                    n) : i && "get"in i && null !== (r = i.get(e, t)) ? r : null == (r = ce.find.attr(e, t)) ? void 0 : r)
            },
            attrHooks: {
                type: {
                    set: function(e, t) {
                        if (!le.radioValue && "radio" === t && fe(e, "input")) {
                            var n = e.value;
                            return e.setAttribute("type", t),
                            n && (e.value = n),
                            t
                        }
                    }
                }
            },
            removeAttr: function(e, t) {
                var n, r = 0, i = t && t.match(D);
                if (i && 1 === e.nodeType)
                    while (n = i[r++])
                        e.removeAttribute(n)
            }
        }),
        mt = {
            set: function(e, t, n) {
                return !1 === t ? ce.removeAttr(e, n) : e.setAttribute(n, n),
                n
            }
        },
        ce.each(ce.expr.match.bool.source.match(/\w+/g), function(e, t) {
            var a = xt[t] || ce.find.attr;
            xt[t] = function(e, t, n) {
                var r, i, o = t.toLowerCase();
                return n || (i = xt[o],
                xt[o] = r,
                r = null != a(e, t, n) ? o : null,
                xt[o] = i),
                r
            }
        });
        var bt = /^(?:input|select|textarea|button)$/i
          , wt = /^(?:a|area)$/i;
        function Tt(e) {
            return (e.match(D) || []).join(" ")
        }
        function Ct(e) {
            return e.getAttribute && e.getAttribute("class") || ""
        }
        function kt(e) {
            return Array.isArray(e) ? e : "string" == typeof e && e.match(D) || []
        }
        ce.fn.extend({
            prop: function(e, t) {
                return M(this, ce.prop, e, t, 1 < arguments.length)
            },
            removeProp: function(e) {
                return this.each(function() {
                    delete this[ce.propFix[e] || e]
                })
            }
        }),
        ce.extend({
            prop: function(e, t, n) {
                var r, i, o = e.nodeType;
                if (3 !== o && 8 !== o && 2 !== o)
                    return 1 === o && ce.isXMLDoc(e) || (t = ce.propFix[t] || t,
                    i = ce.propHooks[t]),
                    void 0 !== n ? i && "set"in i && void 0 !== (r = i.set(e, n, t)) ? r : e[t] = n : i && "get"in i && null !== (r = i.get(e, t)) ? r : e[t]
            },
            propHooks: {
                tabIndex: {
                    get: function(e) {
                        var t = ce.find.attr(e, "tabindex");
                        return t ? parseInt(t, 10) : bt.test(e.nodeName) || wt.test(e.nodeName) && e.href ? 0 : -1
                    }
                }
            },
            propFix: {
                "for": "htmlFor",
                "class": "className"
            }
        }),
        le.optSelected || (ce.propHooks.selected = {
            get: function(e) {
                var t = e.parentNode;
                return t && t.parentNode && t.parentNode.selectedIndex,
                null
            },
            set: function(e) {
                var t = e.parentNode;
                t && (t.selectedIndex,
                t.parentNode && t.parentNode.selectedIndex)
            }
        }),
        ce.each(["tabIndex", "readOnly", "maxLength", "cellSpacing", "cellPadding", "rowSpan", "colSpan", "useMap", "frameBorder", "contentEditable"], function() {
            ce.propFix[this.toLowerCase()] = this
        }),
        ce.fn.extend({
            addClass: function(t) {
                var e, n, r, i, o, a;
                return v(t) ? this.each(function(e) {
                    ce(this).addClass(t.call(this, e, Ct(this)))
                }) : (e = kt(t)).length ? this.each(function() {
                    if (r = Ct(this),
                    n = 1 === this.nodeType && " " + Tt(r) + " ") {
                        for (o = 0; o < e.length; o++)
                            i = e[o],
                            n.indexOf(" " + i + " ") < 0 && (n += i + " ");
                        a = Tt(n),
                        r !== a && this.setAttribute("class", a)
                    }
                }) : this
            },
            removeClass: function(t) {
                var e, n, r, i, o, a;
                return v(t) ? this.each(function(e) {
                    ce(this).removeClass(t.call(this, e, Ct(this)))
                }) : arguments.length ? (e = kt(t)).length ? this.each(function() {
                    if (r = Ct(this),
                    n = 1 === this.nodeType && " " + Tt(r) + " ") {
                        for (o = 0; o < e.length; o++) {
                            i = e[o];
                            while (-1 < n.indexOf(" " + i + " "))
                                n = n.replace(" " + i + " ", " ")
                        }
                        a = Tt(n),
                        r !== a && this.setAttribute("class", a)
                    }
                }) : this : this.attr("class", "")
            },
            toggleClass: function(t, n) {
                var e, r, i, o, a = typeof t, s = "string" === a || Array.isArray(t);
                return v(t) ? this.each(function(e) {
                    ce(this).toggleClass(t.call(this, e, Ct(this), n), n)
                }) : "boolean" == typeof n && s ? n ? this.addClass(t) : this.removeClass(t) : (e = kt(t),
                this.each(function() {
                    if (s)
                        for (o = ce(this),
                        i = 0; i < e.length; i++)
                            r = e[i],
                            o.hasClass(r) ? o.removeClass(r) : o.addClass(r);
                    else
                        void 0 !== t && "boolean" !== a || ((r = Ct(this)) && _.set(this, "__className__", r),
                        this.setAttribute && this.setAttribute("class", r || !1 === t ? "" : _.get(this, "__className__") || ""))
                }))
            },
            hasClass: function(e) {
                var t, n, r = 0;
                t = " " + e + " ";
                while (n = this[r++])
                    if (1 === n.nodeType && -1 < (" " + Tt(Ct(n)) + " ").indexOf(t))
                        return !0;
                return !1
            }
        });
        var St = /\r/g;
        ce.fn.extend({
            val: function(n) {
                var r, e, i, t = this[0];
                return arguments.length ? (i = v(n),
                this.each(function(e) {
                    var t;
                    1 === this.nodeType && (null == (t = i ? n.call(this, e, ce(this).val()) : n) ? t = "" : "number" == typeof t ? t += "" : Array.isArray(t) && (t = ce.map(t, function(e) {
                        return null == e ? "" : e + ""
                    })),
                    (r = ce.valHooks[this.type] || ce.valHooks[this.nodeName.toLowerCase()]) && "set"in r && void 0 !== r.set(this, t, "value") || (this.value = t))
                })) : t ? (r = ce.valHooks[t.type] || ce.valHooks[t.nodeName.toLowerCase()]) && "get"in r && void 0 !== (e = r.get(t, "value")) ? e : "string" == typeof (e = t.value) ? e.replace(St, "") : null == e ? "" : e : void 0
            }
        }),
        ce.extend({
            valHooks: {
                option: {
                    get: function(e) {
                        var t = ce.find.attr(e, "value");
                        return null != t ? t : Tt(ce.text(e))
                    }
                },
                select: {
                    get: function(e) {
                        var t, n, r, i = e.options, o = e.selectedIndex, a = "select-one" === e.type, s = a ? null : [], u = a ? o + 1 : i.length;
                        for (r = o < 0 ? u : a ? o : 0; r < u; r++)
                            if (((n = i[r]).selected || r === o) && !n.disabled && (!n.parentNode.disabled || !fe(n.parentNode, "optgroup"))) {
                                if (t = ce(n).val(),
                                a)
                                    return t;
                                s.push(t)
                            }
                        return s
                    },
                    set: function(e, t) {
                        var n, r, i = e.options, o = ce.makeArray(t), a = i.length;
                        while (a--)
                            ((r = i[a]).selected = -1 < ce.inArray(ce.valHooks.option.get(r), o)) && (n = !0);
                        return n || (e.selectedIndex = -1),
                        o
                    }
                }
            }
        }),
        ce.each(["radio", "checkbox"], function() {
            ce.valHooks[this] = {
                set: function(e, t) {
                    if (Array.isArray(t))
                        return e.checked = -1 < ce.inArray(ce(e).val(), t)
                }
            },
            le.checkOn || (ce.valHooks[this].get = function(e) {
                return null === e.getAttribute("value") ? "on" : e.value
            }
            )
        });
        var Et = ie.location
          , jt = {
            guid: Date.now()
        }
          , At = /\?/;
        ce.parseXML = function(e) {
            var t, n;
            if (!e || "string" != typeof e)
                return null;
            try {
                t = (new ie.DOMParser).parseFromString(e, "text/xml")
            } catch (e) {}
            return n = t && t.getElementsByTagName("parsererror")[0],
            t && !n || ce.error("Invalid XML: " + (n ? ce.map(n.childNodes, function(e) {
                return e.textContent
            }).join("\n") : e)),
            t
        }
        ;
        var Dt = /^(?:focusinfocus|focusoutblur)$/
          , Nt = function(e) {
            e.stopPropagation()
        };
        ce.extend(ce.event, {
            trigger: function(e, t, n, r) {
                var i, o, a, s, u, l, c, f, p = [n || C], d = ue.call(e, "type") ? e.type : e, h = ue.call(e, "namespace") ? e.namespace.split(".") : [];
                if (o = f = a = n = n || C,
                3 !== n.nodeType && 8 !== n.nodeType && !Dt.test(d + ce.event.triggered) && (-1 < d.indexOf(".") && (d = (h = d.split(".")).shift(),
                h.sort()),
                u = d.indexOf(":") < 0 && "on" + d,
                (e = e[ce.expando] ? e : new ce.Event(d,"object" == typeof e && e)).isTrigger = r ? 2 : 3,
                e.namespace = h.join("."),
                e.rnamespace = e.namespace ? new RegExp("(^|\\.)" + h.join("\\.(?:.*\\.|)") + "(\\.|$)") : null,
                e.result = void 0,
                e.target || (e.target = n),
                t = null == t ? [e] : ce.makeArray(t, [e]),
                c = ce.event.special[d] || {},
                r || !c.trigger || !1 !== c.trigger.apply(n, t))) {
                    if (!r && !c.noBubble && !y(n)) {
                        for (s = c.delegateType || d,
                        Dt.test(s + d) || (o = o.parentNode); o; o = o.parentNode)
                            p.push(o),
                            a = o;
                        a === (n.ownerDocument || C) && p.push(a.defaultView || a.parentWindow || ie)
                    }
                    i = 0;
                    while ((o = p[i++]) && !e.isPropagationStopped())
                        f = o,
                        e.type = 1 < i ? s : c.bindType || d,
                        (l = (_.get(o, "events") || Object.create(null))[e.type] && _.get(o, "handle")) && l.apply(o, t),
                        (l = u && o[u]) && l.apply && $(o) && (e.result = l.apply(o, t),
                        !1 === e.result && e.preventDefault());
                    return e.type = d,
                    r || e.isDefaultPrevented() || c._default && !1 !== c._default.apply(p.pop(), t) || !$(n) || u && v(n[d]) && !y(n) && ((a = n[u]) && (n[u] = null),
                    ce.event.triggered = d,
                    e.isPropagationStopped() && f.addEventListener(d, Nt),
                    n[d](),
                    e.isPropagationStopped() && f.removeEventListener(d, Nt),
                    ce.event.triggered = void 0,
                    a && (n[u] = a)),
                    e.result
                }
            },
            simulate: function(e, t, n) {
                var r = ce.extend(new ce.Event, n, {
                    type: e,
                    isSimulated: !0
                });
                ce.event.trigger(r, null, t)
            }
        }),
        ce.fn.extend({
            trigger: function(e, t) {
                return this.each(function() {
                    ce.event.trigger(e, t, this)
                })
            },
            triggerHandler: function(e, t) {
                var n = this[0];
                if (n)
                    return ce.event.trigger(e, t, n, !0)
            }
        });
        var qt = /\[\]$/
          , Lt = /\r?\n/g
          , Ht = /^(?:submit|button|image|reset|file)$/i
          , Ot = /^(?:input|select|textarea|keygen)/i;
        function Pt(n, e, r, i) {
            var t;
            if (Array.isArray(e))
                ce.each(e, function(e, t) {
                    r || qt.test(n) ? i(n, t) : Pt(n + "[" + ("object" == typeof t && null != t ? e : "") + "]", t, r, i)
                });
            else if (r || "object" !== x(e))
                i(n, e);
            else
                for (t in e)
                    Pt(n + "[" + t + "]", e[t], r, i)
        }
        ce.param = function(e, t) {
            var n, r = [], i = function(e, t) {
                var n = v(t) ? t() : t;
                r[r.length] = encodeURIComponent(e) + "=" + encodeURIComponent(null == n ? "" : n)
            };
            if (null == e)
                return "";
            if (Array.isArray(e) || e.jquery && !ce.isPlainObject(e))
                ce.each(e, function() {
                    i(this.name, this.value)
                });
            else
                for (n in e)
                    Pt(n, e[n], t, i);
            return r.join("&")
        }
        ,
        ce.fn.extend({
            serialize: function() {
                return ce.param(this.serializeArray())
            },
            serializeArray: function() {
                return this.map(function() {
                    var e = ce.prop(this, "elements");
                    return e ? ce.makeArray(e) : this
                }).filter(function() {
                    var e = this.type;
                    return this.name && !ce(this).is(":disabled") && Ot.test(this.nodeName) && !Ht.test(e) && (this.checked || !we.test(e))
                }).map(function(e, t) {
                    var n = ce(this).val();
                    return null == n ? null : Array.isArray(n) ? ce.map(n, function(e) {
                        return {
                            name: t.name,
                            value: e.replace(Lt, "\r\n")
                        }
                    }) : {
                        name: t.name,
                        value: n.replace(Lt, "\r\n")
                    }
                }).get()
            }
        });
        var Mt = /%20/g
          , Rt = /#.*$/
          , It = /([?&])_=[^&]*/
          , Wt = /^(.*?):[ \t]*([^\r\n]*)$/gm
          , Ft = /^(?:GET|HEAD)$/
          , $t = /^\/\//
          , Bt = {}
          , _t = {}
          , zt = "*/".concat("*")
          , Xt = C.createElement("a");
        function Ut(o) {
            return function(e, t) {
                "string" != typeof e && (t = e,
                e = "*");
                var n, r = 0, i = e.toLowerCase().match(D) || [];
                if (v(t))
                    while (n = i[r++])
                        "+" === n[0] ? (n = n.slice(1) || "*",
                        (o[n] = o[n] || []).unshift(t)) : (o[n] = o[n] || []).push(t)
            }
        }
        function Vt(t, i, o, a) {
            var s = {}
              , u = t === _t;
            function l(e) {
                var r;
                return s[e] = !0,
                ce.each(t[e] || [], function(e, t) {
                    var n = t(i, o, a);
                    return "string" != typeof n || u || s[n] ? u ? !(r = n) : void 0 : (i.dataTypes.unshift(n),
                    l(n),
                    !1)
                }),
                r
            }
            return l(i.dataTypes[0]) || !s["*"] && l("*")
        }
        function Gt(e, t) {
            var n, r, i = ce.ajaxSettings.flatOptions || {};
            for (n in t)
                void 0 !== t[n] && ((i[n] ? e : r || (r = {}))[n] = t[n]);
            return r && ce.extend(!0, e, r),
            e
        }
        Xt.href = Et.href,
        ce.extend({
            active: 0,
            lastModified: {},
            etag: {},
            ajaxSettings: {
                url: Et.href,
                type: "GET",
                isLocal: /^(?:about|app|app-storage|.+-extension|file|res|widget):$/.test(Et.protocol),
                global: !0,
                processData: !0,
                async: !0,
                contentType: "application/x-www-form-urlencoded; charset=UTF-8",
                accepts: {
                    "*": zt,
                    text: "text/plain",
                    html: "text/html",
                    xml: "application/xml, text/xml",
                    json: "application/json, text/javascript"
                },
                contents: {
                    xml: /\bxml\b/,
                    html: /\bhtml/,
                    json: /\bjson\b/
                },
                responseFields: {
                    xml: "responseXML",
                    text: "responseText",
                    json: "responseJSON"
                },
                converters: {
                    "* text": String,
                    "text html": !0,
                    "text json": JSON.parse,
                    "text xml": ce.parseXML
                },
                flatOptions: {
                    url: !0,
                    context: !0
                }
            },
            ajaxSetup: function(e, t) {
                return t ? Gt(Gt(e, ce.ajaxSettings), t) : Gt(ce.ajaxSettings, e)
            },
            ajaxPrefilter: Ut(Bt),
            ajaxTransport: Ut(_t),
            ajax: function(e, t) {
                "object" == typeof e && (t = e,
                e = void 0),
                t = t || {};
                var c, f, p, n, d, r, h, g, i, o, v = ce.ajaxSetup({}, t), y = v.context || v, m = v.context && (y.nodeType || y.jquery) ? ce(y) : ce.event, x = ce.Deferred(), b = ce.Callbacks("once memory"), w = v.statusCode || {}, a = {}, s = {}, u = "canceled", T = {
                    readyState: 0,
                    getResponseHeader: function(e) {
                        var t;
                        if (h) {
                            if (!n) {
                                n = {};
                                while (t = Wt.exec(p))
                                    n[t[1].toLowerCase() + " "] = (n[t[1].toLowerCase() + " "] || []).concat(t[2])
                            }
                            t = n[e.toLowerCase() + " "]
                        }
                        return null == t ? null : t.join(", ")
                    },
                    getAllResponseHeaders: function() {
                        return h ? p : null
                    },
                    setRequestHeader: function(e, t) {
                        return null == h && (e = s[e.toLowerCase()] = s[e.toLowerCase()] || e,
                        a[e] = t),
                        this
                    },
                    overrideMimeType: function(e) {
                        return null == h && (v.mimeType = e),
                        this
                    },
                    statusCode: function(e) {
                        var t;
                        if (e)
                            if (h)
                                T.always(e[T.status]);
                            else
                                for (t in e)
                                    w[t] = [w[t], e[t]];
                        return this
                    },
                    abort: function(e) {
                        var t = e || u;
                        return c && c.abort(t),
                        l(0, t),
                        this
                    }
                };
                if (x.promise(T),
                v.url = ((e || v.url || Et.href) + "").replace($t, Et.protocol + "//"),
                v.type = t.method || t.type || v.method || v.type,
                v.dataTypes = (v.dataType || "*").toLowerCase().match(D) || [""],
                null == v.crossDomain) {
                    r = C.createElement("a");
                    try {
                        r.href = v.url,
                        r.href = r.href,
                        v.crossDomain = Xt.protocol + "//" + Xt.host != r.protocol + "//" + r.host
                    } catch (e) {
                        v.crossDomain = !0
                    }
                }
                if (v.data && v.processData && "string" != typeof v.data && (v.data = ce.param(v.data, v.traditional)),
                Vt(Bt, v, t, T),
                h)
                    return T;
                for (i in (g = ce.event && v.global) && 0 == ce.active++ && ce.event.trigger("ajaxStart"),
                v.type = v.type.toUpperCase(),
                v.hasContent = !Ft.test(v.type),
                f = v.url.replace(Rt, ""),
                v.hasContent ? v.data && v.processData && 0 === (v.contentType || "").indexOf("application/x-www-form-urlencoded") && (v.data = v.data.replace(Mt, "+")) : (o = v.url.slice(f.length),
                v.data && (v.processData || "string" == typeof v.data) && (f += (At.test(f) ? "&" : "?") + v.data,
                delete v.data),
                !1 === v.cache && (f = f.replace(It, "$1"),
                o = (At.test(f) ? "&" : "?") + "_=" + jt.guid++ + o),
                v.url = f + o),
                v.ifModified && (ce.lastModified[f] && T.setRequestHeader("If-Modified-Since", ce.lastModified[f]),
                ce.etag[f] && T.setRequestHeader("If-None-Match", ce.etag[f])),
                (v.data && v.hasContent && !1 !== v.contentType || t.contentType) && T.setRequestHeader("Content-Type", v.contentType),
                T.setRequestHeader("Accept", v.dataTypes[0] && v.accepts[v.dataTypes[0]] ? v.accepts[v.dataTypes[0]] + ("*" !== v.dataTypes[0] ? ", " + zt + "; q=0.01" : "") : v.accepts["*"]),
                v.headers)
                    T.setRequestHeader(i, v.headers[i]);
                if (v.beforeSend && (!1 === v.beforeSend.call(y, T, v) || h))
                    return T.abort();
                if (u = "abort",
                b.add(v.complete),
                T.done(v.success),
                T.fail(v.error),
                c = Vt(_t, v, t, T)) {
                    if (T.readyState = 1,
                    g && m.trigger("ajaxSend", [T, v]),
                    h)
                        return T;
                    v.async && 0 < v.timeout && (d = ie.setTimeout(function() {
                        T.abort("timeout")
                    }, v.timeout));
                    try {
                        h = !1,
                        c.send(a, l)
                    } catch (e) {
                        if (h)
                            throw e;
                        l(-1, e)
                    }
                } else
                    l(-1, "No Transport");
                function l(e, t, n, r) {
                    var i, o, a, s, u, l = t;
                    h || (h = !0,
                    d && ie.clearTimeout(d),
                    c = void 0,
                    p = r || "",
                    T.readyState = 0 < e ? 4 : 0,
                    i = 200 <= e && e < 300 || 304 === e,
                    n && (s = function(e, t, n) {
                        var r, i, o, a, s = e.contents, u = e.dataTypes;
                        while ("*" === u[0])
                            u.shift(),
                            void 0 === r && (r = e.mimeType || t.getResponseHeader("Content-Type"));
                        if (r)
                            for (i in s)
                                if (s[i] && s[i].test(r)) {
                                    u.unshift(i);
                                    break
                                }
                        if (u[0]in n)
                            o = u[0];
                        else {
                            for (i in n) {
                                if (!u[0] || e.converters[i + " " + u[0]]) {
                                    o = i;
                                    break
                                }
                                a || (a = i)
                            }
                            o = o || a
                        }
                        if (o)
                            return o !== u[0] && u.unshift(o),
                            n[o]
                    }(v, T, n)),
                    !i && -1 < ce.inArray("script", v.dataTypes) && ce.inArray("json", v.dataTypes) < 0 && (v.converters["text script"] = function() {}
                    ),
                    s = function(e, t, n, r) {
                        var i, o, a, s, u, l = {}, c = e.dataTypes.slice();
                        if (c[1])
                            for (a in e.converters)
                                l[a.toLowerCase()] = e.converters[a];
                        o = c.shift();
                        while (o)
                            if (e.responseFields[o] && (n[e.responseFields[o]] = t),
                            !u && r && e.dataFilter && (t = e.dataFilter(t, e.dataType)),
                            u = o,
                            o = c.shift())
                                if ("*" === o)
                                    o = u;
                                else if ("*" !== u && u !== o) {
                                    if (!(a = l[u + " " + o] || l["* " + o]))
                                        for (i in l)
                                            if ((s = i.split(" "))[1] === o && (a = l[u + " " + s[0]] || l["* " + s[0]])) {
                                                !0 === a ? a = l[i] : !0 !== l[i] && (o = s[0],
                                                c.unshift(s[1]));
                                                break
                                            }
                                    if (!0 !== a)
                                        if (a && e["throws"])
                                            t = a(t);
                                        else
                                            try {
                                                t = a(t)
                                            } catch (e) {
                                                return {
                                                    state: "parsererror",
                                                    error: a ? e : "No conversion from " + u + " to " + o
                                                }
                                            }
                                }
                        return {
                            state: "success",
                            data: t
                        }
                    }(v, s, T, i),
                    i ? (v.ifModified && ((u = T.getResponseHeader("Last-Modified")) && (ce.lastModified[f] = u),
                    (u = T.getResponseHeader("etag")) && (ce.etag[f] = u)),
                    204 === e || "HEAD" === v.type ? l = "nocontent" : 304 === e ? l = "notmodified" : (l = s.state,
                    o = s.data,
                    i = !(a = s.error))) : (a = l,
                    !e && l || (l = "error",
                    e < 0 && (e = 0))),
                    T.status = e,
                    T.statusText = (t || l) + "",
                    i ? x.resolveWith(y, [o, l, T]) : x.rejectWith(y, [T, l, a]),
                    T.statusCode(w),
                    w = void 0,
                    g && m.trigger(i ? "ajaxSuccess" : "ajaxError", [T, v, i ? o : a]),
                    b.fireWith(y, [T, l]),
                    g && (m.trigger("ajaxComplete", [T, v]),
                    --ce.active || ce.event.trigger("ajaxStop")))
                }
                return T
            },
            getJSON: function(e, t, n) {
                return ce.get(e, t, n, "json")
            },
            getScript: function(e, t) {
                return ce.get(e, void 0, t, "script")
            }
        }),
        ce.each(["get", "post"], function(e, i) {
            ce[i] = function(e, t, n, r) {
                return v(t) && (r = r || n,
                n = t,
                t = void 0),
                ce.ajax(ce.extend({
                    url: e,
                    type: i,
                    dataType: r,
                    data: t,
                    success: n
                }, ce.isPlainObject(e) && e))
            }
        }),
        ce.ajaxPrefilter(function(e) {
            var t;
            for (t in e.headers)
                "content-type" === t.toLowerCase() && (e.contentType = e.headers[t] || "")
        }),
        ce._evalUrl = function(e, t, n) {
            return ce.ajax({
                url: e,
                type: "GET",
                dataType: "script",
                cache: !0,
                async: !1,
                global: !1,
                converters: {
                    "text script": function() {}
                },
                dataFilter: function(e) {
                    ce.globalEval(e, t, n)
                }
            })
        }
        ,
        ce.fn.extend({
            wrapAll: function(e) {
                var t;
                return this[0] && (v(e) && (e = e.call(this[0])),
                t = ce(e, this[0].ownerDocument).eq(0).clone(!0),
                this[0].parentNode && t.insertBefore(this[0]),
                t.map(function() {
                    var e = this;
                    while (e.firstElementChild)
                        e = e.firstElementChild;
                    return e
                }).append(this)),
                this
            },
            wrapInner: function(n) {
                return v(n) ? this.each(function(e) {
                    ce(this).wrapInner(n.call(this, e))
                }) : this.each(function() {
                    var e = ce(this)
                      , t = e.contents();
                    t.length ? t.wrapAll(n) : e.append(n)
                })
            },
            wrap: function(t) {
                var n = v(t);
                return this.each(function(e) {
                    ce(this).wrapAll(n ? t.call(this, e) : t)
                })
            },
            unwrap: function(e) {
                return this.parent(e).not("body").each(function() {
                    ce(this).replaceWith(this.childNodes)
                }),
                this
            }
        }),
        ce.expr.pseudos.hidden = function(e) {
            return !ce.expr.pseudos.visible(e)
        }
        ,
        ce.expr.pseudos.visible = function(e) {
            return !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length)
        }
        ,
        ce.ajaxSettings.xhr = function() {
            try {
                return new ie.XMLHttpRequest
            } catch (e) {}
        }
        ;
        var Yt = {
            0: 200,
            1223: 204
        }
          , Qt = ce.ajaxSettings.xhr();
        le.cors = !!Qt && "withCredentials"in Qt,
        le.ajax = Qt = !!Qt,
        ce.ajaxTransport(function(i) {
            var o, a;
            if (le.cors || Qt && !i.crossDomain)
                return {
                    send: function(e, t) {
                        var n, r = i.xhr();
                        if (r.open(i.type, i.url, i.async, i.username, i.password),
                        i.xhrFields)
                            for (n in i.xhrFields)
                                r[n] = i.xhrFields[n];
                        for (n in i.mimeType && r.overrideMimeType && r.overrideMimeType(i.mimeType),
                        i.crossDomain || e["X-Requested-With"] || (e["X-Requested-With"] = "XMLHttpRequest"),
                        e)
                            r.setRequestHeader(n, e[n]);
                        o = function(e) {
                            return function() {
                                o && (o = a = r.onload = r.onerror = r.onabort = r.ontimeout = r.onreadystatechange = null,
                                "abort" === e ? r.abort() : "error" === e ? "number" != typeof r.status ? t(0, "error") : t(r.status, r.statusText) : t(Yt[r.status] || r.status, r.statusText, "text" !== (r.responseType || "text") || "string" != typeof r.responseText ? {
                                    binary: r.response
                                } : {
                                    text: r.responseText
                                }, r.getAllResponseHeaders()))
                            }
                        }
                        ,
                        r.onload = o(),
                        a = r.onerror = r.ontimeout = o("error"),
                        void 0 !== r.onabort ? r.onabort = a : r.onreadystatechange = function() {
                            4 === r.readyState && ie.setTimeout(function() {
                                o && a()
                            })
                        }
                        ,
                        o = o("abort");
                        try {
                            r.send(i.hasContent && i.data || null)
                        } catch (e) {
                            if (o)
                                throw e
                        }
                    },
                    abort: function() {
                        o && o()
                    }
                }
        }),
        ce.ajaxPrefilter(function(e) {
            e.crossDomain && (e.contents.script = !1)
        }),
        ce.ajaxSetup({
            accepts: {
                script: "text/javascript, application/javascript, application/ecmascript, application/x-ecmascript"
            },
            contents: {
                script: /\b(?:java|ecma)script\b/
            },
            converters: {
                "text script": function(e) {
                    return ce.globalEval(e),
                    e
                }
            }
        }),
        ce.ajaxPrefilter("script", function(e) {
            void 0 === e.cache && (e.cache = !1),
            e.crossDomain && (e.type = "GET")
        }),
        ce.ajaxTransport("script", function(n) {
            var r, i;
            if (n.crossDomain || n.scriptAttrs)
                return {
                    send: function(e, t) {
                        r = ce("<script>").attr(n.scriptAttrs || {}).prop({
                            charset: n.scriptCharset,
                            src: n.url
                        }).on("load error", i = function(e) {
                            r.remove(),
                            i = null,
                            e && t("error" === e.type ? 404 : 200, e.type)
                        }
                        ),
                        C.head.appendChild(r[0])
                    },
                    abort: function() {
                        i && i()
                    }
                }
        });
        var Jt, Kt = [], Zt = /(=)\?(?=&|$)|\?\?/;
        ce.ajaxSetup({
            jsonp: "callback",
            jsonpCallback: function() {
                var e = Kt.pop() || ce.expando + "_" + jt.guid++;
                return this[e] = !0,
                e
            }
        }),
        ce.ajaxPrefilter("json jsonp", function(e, t, n) {
            var r, i, o, a = !1 !== e.jsonp && (Zt.test(e.url) ? "url" : "string" == typeof e.data && 0 === (e.contentType || "").indexOf("application/x-www-form-urlencoded") && Zt.test(e.data) && "data");
            if (a || "jsonp" === e.dataTypes[0])
                return r = e.jsonpCallback = v(e.jsonpCallback) ? e.jsonpCallback() : e.jsonpCallback,
                a ? e[a] = e[a].replace(Zt, "$1" + r) : !1 !== e.jsonp && (e.url += (At.test(e.url) ? "&" : "?") + e.jsonp + "=" + r),
                e.converters["script json"] = function() {
                    return o || ce.error(r + " was not called"),
                    o[0]
                }
                ,
                e.dataTypes[0] = "json",
                i = ie[r],
                ie[r] = function() {
                    o = arguments
                }
                ,
                n.always(function() {
                    void 0 === i ? ce(ie).removeProp(r) : ie[r] = i,
                    e[r] && (e.jsonpCallback = t.jsonpCallback,
                    Kt.push(r)),
                    o && v(i) && i(o[0]),
                    o = i = void 0
                }),
                "script"
        }),
        le.createHTMLDocument = ((Jt = C.implementation.createHTMLDocument("").body).innerHTML = "<form></form><form></form>",
        2 === Jt.childNodes.length),
        ce.parseHTML = function(e, t, n) {
            return "string" != typeof e ? [] : ("boolean" == typeof t && (n = t,
            t = !1),
            t || (le.createHTMLDocument ? ((r = (t = C.implementation.createHTMLDocument("")).createElement("base")).href = C.location.href,
            t.head.appendChild(r)) : t = C),
            o = !n && [],
            (i = w.exec(e)) ? [t.createElement(i[1])] : (i = Ae([e], t, o),
            o && o.length && ce(o).remove(),
            ce.merge([], i.childNodes)));
            var r, i, o
        }
        ,
        ce.fn.load = function(e, t, n) {
            var r, i, o, a = this, s = e.indexOf(" ");
            return -1 < s && (r = Tt(e.slice(s)),
            e = e.slice(0, s)),
            v(t) ? (n = t,
            t = void 0) : t && "object" == typeof t && (i = "POST"),
            0 < a.length && ce.ajax({
                url: e,
                type: i || "GET",
                dataType: "html",
                data: t
            }).done(function(e) {
                o = arguments,
                a.html(r ? ce("<div>").append(ce.parseHTML(e)).find(r) : e)
            }).always(n && function(e, t) {
                a.each(function() {
                    n.apply(this, o || [e.responseText, t, e])
                })
            }
            ),
            this
        }
        ,
        ce.expr.pseudos.animated = function(t) {
            return ce.grep(ce.timers, function(e) {
                return t === e.elem
            }).length
        }
        ,
        ce.offset = {
            setOffset: function(e, t, n) {
                var r, i, o, a, s, u, l = ce.css(e, "position"), c = ce(e), f = {};
                "static" === l && (e.style.position = "relative"),
                s = c.offset(),
                o = ce.css(e, "top"),
                u = ce.css(e, "left"),
                ("absolute" === l || "fixed" === l) && -1 < (o + u).indexOf("auto") ? (a = (r = c.position()).top,
                i = r.left) : (a = parseFloat(o) || 0,
                i = parseFloat(u) || 0),
                v(t) && (t = t.call(e, n, ce.extend({}, s))),
                null != t.top && (f.top = t.top - s.top + a),
                null != t.left && (f.left = t.left - s.left + i),
                "using"in t ? t.using.call(e, f) : c.css(f)
            }
        },
        ce.fn.extend({
            offset: function(t) {
                if (arguments.length)
                    return void 0 === t ? this : this.each(function(e) {
                        ce.offset.setOffset(this, t, e)
                    });
                var e, n, r = this[0];
                return r ? r.getClientRects().length ? (e = r.getBoundingClientRect(),
                n = r.ownerDocument.defaultView,
                {
                    top: e.top + n.pageYOffset,
                    left: e.left + n.pageXOffset
                }) : {
                    top: 0,
                    left: 0
                } : void 0
            },
            position: function() {
                if (this[0]) {
                    var e, t, n, r = this[0], i = {
                        top: 0,
                        left: 0
                    };
                    if ("fixed" === ce.css(r, "position"))
                        t = r.getBoundingClientRect();
                    else {
                        t = this.offset(),
                        n = r.ownerDocument,
                        e = r.offsetParent || n.documentElement;
                        while (e && (e === n.body || e === n.documentElement) && "static" === ce.css(e, "position"))
                            e = e.parentNode;
                        e && e !== r && 1 === e.nodeType && ((i = ce(e).offset()).top += ce.css(e, "borderTopWidth", !0),
                        i.left += ce.css(e, "borderLeftWidth", !0))
                    }
                    return {
                        top: t.top - i.top - ce.css(r, "marginTop", !0),
                        left: t.left - i.left - ce.css(r, "marginLeft", !0)
                    }
                }
            },
            offsetParent: function() {
                return this.map(function() {
                    var e = this.offsetParent;
                    while (e && "static" === ce.css(e, "position"))
                        e = e.offsetParent;
                    return e || J
                })
            }
        }),
        ce.each({
            scrollLeft: "pageXOffset",
            scrollTop: "pageYOffset"
        }, function(t, i) {
            var o = "pageYOffset" === i;
            ce.fn[t] = function(e) {
                return M(this, function(e, t, n) {
                    var r;
                    if (y(e) ? r = e : 9 === e.nodeType && (r = e.defaultView),
                    void 0 === n)
                        return r ? r[i] : e[t];
                    r ? r.scrollTo(o ? r.pageXOffset : n, o ? n : r.pageYOffset) : e[t] = n
                }, t, e, arguments.length)
            }
        }),
        ce.each(["top", "left"], function(e, n) {
            ce.cssHooks[n] = Ye(le.pixelPosition, function(e, t) {
                if (t)
                    return t = Ge(e, n),
                    _e.test(t) ? ce(e).position()[n] + "px" : t
            })
        }),
        ce.each({
            Height: "height",
            Width: "width"
        }, function(a, s) {
            ce.each({
                padding: "inner" + a,
                content: s,
                "": "outer" + a
            }, function(r, o) {
                ce.fn[o] = function(e, t) {
                    var n = arguments.length && (r || "boolean" != typeof e)
                      , i = r || (!0 === e || !0 === t ? "margin" : "border");
                    return M(this, function(e, t, n) {
                        var r;
                        return y(e) ? 0 === o.indexOf("outer") ? e["inner" + a] : e.document.documentElement["client" + a] : 9 === e.nodeType ? (r = e.documentElement,
                        Math.max(e.body["scroll" + a], r["scroll" + a], e.body["offset" + a], r["offset" + a], r["client" + a])) : void 0 === n ? ce.css(e, t, i) : ce.style(e, t, n, i)
                    }, s, n ? e : void 0, n)
                }
            })
        }),
        ce.each(["ajaxStart", "ajaxStop", "ajaxComplete", "ajaxError", "ajaxSuccess", "ajaxSend"], function(e, t) {
            ce.fn[t] = function(e) {
                return this.on(t, e)
            }
        }),
        ce.fn.extend({
            bind: function(e, t, n) {
                return this.on(e, null, t, n)
            },
            unbind: function(e, t) {
                return this.off(e, null, t)
            },
            delegate: function(e, t, n, r) {
                return this.on(t, e, n, r)
            },
            undelegate: function(e, t, n) {
                return 1 === arguments.length ? this.off(e, "**") : this.off(t, e || "**", n)
            },
            hover: function(e, t) {
                return this.on("mouseenter", e).on("mouseleave", t || e)
            }
        }),
        ce.each("blur focus focusin focusout resize scroll click dblclick mousedown mouseup mousemove mouseover mouseout mouseenter mouseleave change select submit keydown keypress keyup contextmenu".split(" "), function(e, n) {
            ce.fn[n] = function(e, t) {
                return 0 < arguments.length ? this.on(n, null, e, t) : this.trigger(n)
            }
        });
        var en = /^[\s\uFEFF\xA0]+|([^\s\uFEFF\xA0])[\s\uFEFF\xA0]+$/g;
        ce.proxy = function(e, t) {
            var n, r, i;
            if ("string" == typeof t && (n = e[t],
            t = e,
            e = n),
            v(e))
                return r = ae.call(arguments, 2),
                (i = function() {
                    return e.apply(t || this, r.concat(ae.call(arguments)))
                }
                ).guid = e.guid = e.guid || ce.guid++,
                i
        }
        ,
        ce.holdReady = function(e) {
            e ? ce.readyWait++ : ce.ready(!0)
        }
        ,
        ce.isArray = Array.isArray,
        ce.parseJSON = JSON.parse,
        ce.nodeName = fe,
        ce.isFunction = v,
        ce.isWindow = y,
        ce.camelCase = F,
        ce.type = x,
        ce.now = Date.now,
        ce.isNumeric = function(e) {
            var t = ce.type(e);
            return ("number" === t || "string" === t) && !isNaN(e - parseFloat(e))
        }
        ,
        ce.trim = function(e) {
            return null == e ? "" : (e + "").replace(en, "$1")
        }
        ,
        "function" == typeof define && define.amd && define("jquery", [], function() {
            return ce
        });
        var tn = ie.jQuery
          , nn = ie.$;
        return ce.noConflict = function(e) {
            return ie.$ === ce && (ie.$ = nn),
            e && ie.jQuery === ce && (ie.jQuery = tn),
            ce
        }
        ,
        "undefined" == typeof e && (ie.jQuery = ie.$ = ce),
        ce
    });
    jQuery.noConflict();
}
var configWT = configWT;
var hexcase = 0;
var b64pad = "";
var chrsz = 8;
function hex_md5(s) {
    return binl2hex(core_md5(str2binl(s), s.length * chrsz))
}
function b64_md5(s) {
    return binl2b64(core_md5(str2binl(s), s.length * chrsz))
}
function str_md5(s) {
    return binl2str(core_md5(str2binl(s), s.length * chrsz))
}
function hex_hmac_md5(key, data) {
    return binl2hex(core_hmac_md5(key, data))
}
function b64_hmac_md5(key, data) {
    return binl2b64(core_hmac_md5(key, data))
}
function str_hmac_md5(key, data) {
    return binl2str(core_hmac_md5(key, data))
}
function md5_vm_test() {
    return hex_md5("abc") == "900150983cd24fb0d6963f7d28e17f72"
}
function core_md5(x, len) {
    x[len >> 5] |= 128 << ((len) % 32);
    x[(((len + 64) >>> 9) << 4) + 14] = len;
    var a = 1732584193;
    var b = -271733879;
    var c = -1732584194;
    var d = 271733878;
    for (var i = 0; i < x.length; i += 16) {
        var olda = a;
        var oldb = b;
        var oldc = c;
        var oldd = d;
        a = md5_ff(a, b, c, d, x[i + 0], 7, -680876936);
        d = md5_ff(d, a, b, c, x[i + 1], 12, -389564586);
        c = md5_ff(c, d, a, b, x[i + 2], 17, 606105819);
        b = md5_ff(b, c, d, a, x[i + 3], 22, -1044525330);
        a = md5_ff(a, b, c, d, x[i + 4], 7, -176418897);
        d = md5_ff(d, a, b, c, x[i + 5], 12, 1200080426);
        c = md5_ff(c, d, a, b, x[i + 6], 17, -1473231341);
        b = md5_ff(b, c, d, a, x[i + 7], 22, -45705983);
        a = md5_ff(a, b, c, d, x[i + 8], 7, 1770035416);
        d = md5_ff(d, a, b, c, x[i + 9], 12, -1958414417);
        c = md5_ff(c, d, a, b, x[i + 10], 17, -42063);
        b = md5_ff(b, c, d, a, x[i + 11], 22, -1990404162);
        a = md5_ff(a, b, c, d, x[i + 12], 7, 1804603682);
        d = md5_ff(d, a, b, c, x[i + 13], 12, -40341101);
        c = md5_ff(c, d, a, b, x[i + 14], 17, -1502002290);
        b = md5_ff(b, c, d, a, x[i + 15], 22, 1236535329);
        a = md5_gg(a, b, c, d, x[i + 1], 5, -165796510);
        d = md5_gg(d, a, b, c, x[i + 6], 9, -1069501632);
        c = md5_gg(c, d, a, b, x[i + 11], 14, 643717713);
        b = md5_gg(b, c, d, a, x[i + 0], 20, -373897302);
        a = md5_gg(a, b, c, d, x[i + 5], 5, -701558691);
        d = md5_gg(d, a, b, c, x[i + 10], 9, 38016083);
        c = md5_gg(c, d, a, b, x[i + 15], 14, -660478335);
        b = md5_gg(b, c, d, a, x[i + 4], 20, -405537848);
        a = md5_gg(a, b, c, d, x[i + 9], 5, 568446438);
        d = md5_gg(d, a, b, c, x[i + 14], 9, -1019803690);
        c = md5_gg(c, d, a, b, x[i + 3], 14, -187363961);
        b = md5_gg(b, c, d, a, x[i + 8], 20, 1163531501);
        a = md5_gg(a, b, c, d, x[i + 13], 5, -1444681467);
        d = md5_gg(d, a, b, c, x[i + 2], 9, -51403784);
        c = md5_gg(c, d, a, b, x[i + 7], 14, 1735328473);
        b = md5_gg(b, c, d, a, x[i + 12], 20, -1926607734);
        a = md5_hh(a, b, c, d, x[i + 5], 4, -378558);
        d = md5_hh(d, a, b, c, x[i + 8], 11, -2022574463);
        c = md5_hh(c, d, a, b, x[i + 11], 16, 1839030562);
        b = md5_hh(b, c, d, a, x[i + 14], 23, -35309556);
        a = md5_hh(a, b, c, d, x[i + 1], 4, -1530992060);
        d = md5_hh(d, a, b, c, x[i + 4], 11, 1272893353);
        c = md5_hh(c, d, a, b, x[i + 7], 16, -155497632);
        b = md5_hh(b, c, d, a, x[i + 10], 23, -1094730640);
        a = md5_hh(a, b, c, d, x[i + 13], 4, 681279174);
        d = md5_hh(d, a, b, c, x[i + 0], 11, -358537222);
        c = md5_hh(c, d, a, b, x[i + 3], 16, -722521979);
        b = md5_hh(b, c, d, a, x[i + 6], 23, 76029189);
        a = md5_hh(a, b, c, d, x[i + 9], 4, -640364487);
        d = md5_hh(d, a, b, c, x[i + 12], 11, -421815835);
        c = md5_hh(c, d, a, b, x[i + 15], 16, 530742520);
        b = md5_hh(b, c, d, a, x[i + 2], 23, -995338651);
        a = md5_ii(a, b, c, d, x[i + 0], 6, -198630844);
        d = md5_ii(d, a, b, c, x[i + 7], 10, 1126891415);
        c = md5_ii(c, d, a, b, x[i + 14], 15, -1416354905);
        b = md5_ii(b, c, d, a, x[i + 5], 21, -57434055);
        a = md5_ii(a, b, c, d, x[i + 12], 6, 1700485571);
        d = md5_ii(d, a, b, c, x[i + 3], 10, -1894986606);
        c = md5_ii(c, d, a, b, x[i + 10], 15, -1051523);
        b = md5_ii(b, c, d, a, x[i + 1], 21, -2054922799);
        a = md5_ii(a, b, c, d, x[i + 8], 6, 1873313359);
        d = md5_ii(d, a, b, c, x[i + 15], 10, -30611744);
        c = md5_ii(c, d, a, b, x[i + 6], 15, -1560198380);
        b = md5_ii(b, c, d, a, x[i + 13], 21, 1309151649);
        a = md5_ii(a, b, c, d, x[i + 4], 6, -145523070);
        d = md5_ii(d, a, b, c, x[i + 11], 10, -1120210379);
        c = md5_ii(c, d, a, b, x[i + 2], 15, 718787259);
        b = md5_ii(b, c, d, a, x[i + 9], 21, -343485551);
        a = safe_add(a, olda);
        b = safe_add(b, oldb);
        c = safe_add(c, oldc);
        d = safe_add(d, oldd)
    }
    return Array(a, b, c, d)
}
;function md5_cmn(q, a, b, x, s, t) {
    return safe_add(bit_rol(safe_add(safe_add(a, q), safe_add(x, t)), s), b)
}
;function md5_ff(a, b, c, d, x, s, t) {
    return md5_cmn((b & c) | ((~b) & d), a, b, x, s, t)
}
;function md5_gg(a, b, c, d, x, s, t) {
    return md5_cmn((b & d) | (c & (~d)), a, b, x, s, t)
}
;function md5_hh(a, b, c, d, x, s, t) {
    return md5_cmn(b ^ c ^ d, a, b, x, s, t)
}
;function md5_ii(a, b, c, d, x, s, t) {
    return md5_cmn(c ^ (b | (~d)), a, b, x, s, t)
}
;function core_hmac_md5(key, data) {
    var bkey = str2binl(key);
    if (bkey.length > 16) {
        bkey = core_md5(bkey, key.length * chrsz)
    }
    ;var ipad = Array(16)
      , opad = Array(16);
    for (var i = 0; i < 16; i++) {
        ipad[i] = bkey[i] ^ 909522486;
        opad[i] = bkey[i] ^ 1549556828
    }
    ;var hash = core_md5(ipad.concat(str2binl(data)), 512 + data.length * chrsz);
    return core_md5(opad.concat(hash), 512 + 128)
}
;function safe_add(x, y) {
    var lsw = (x & 65535) + (y & 65535);
    var msw = (x >> 16) + (y >> 16) + (lsw >> 16);
    return (msw << 16) | (lsw & 65535)
}
;function bit_rol(num, cnt) {
    return (num << cnt) | (num >>> (32 - cnt))
}
;function str2binl(str) {
    var bin = Array();
    var mask = (1 << chrsz) - 1;
    for (var i = 0; i < str.length * chrsz; i += chrsz) {
        bin[i >> 5] |= (str.charCodeAt(i / chrsz) & mask) << (i % 32)
    }
    ;return bin
}
;function binl2str(bin) {
    var str = "";
    var mask = (1 << chrsz) - 1;
    for (var i = 0; i < bin.length * 32; i += chrsz) {
        str += String.fromCharCode((bin[i >> 5] >>> (i % 32)) & mask)
    }
    ;return str
}
;function binl2hex(binarray) {
    var hex_tab = hexcase ? "0123456789ABCDEF" : "0123456789abcdef";
    var str = "";
    for (var i = 0; i < binarray.length * 4; i++) {
        str += hex_tab.charAt((binarray[i >> 2] >> ((i % 4) * 8 + 4)) & 15) + hex_tab.charAt((binarray[i >> 2] >> ((i % 4) * 8)) & 15)
    }
    ;return str
}
;function binl2b64(binarray) {
    var tab = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    var str = "";
    for (var i = 0; i < binarray.length * 4; i += 3) {
        var triplet = (((binarray[i >> 2] >> 8 * (i % 4)) & 255) << 16) | (((binarray[i + 1 >> 2] >> 8 * ((i + 1) % 4)) & 255) << 8) | ((binarray[i + 2 >> 2] >> 8 * ((i + 2) % 4)) & 255);
        for (var j = 0; j < 4; j++) {
            if (i * 8 + j * 6 > binarray.length * 32) {
                str += b64pad
            } else {
                str += tab.charAt((triplet >> 6 * (3 - j)) & 63)
            }
        }
    }
    ;return str
}
;var fashion = {
    mobile_os: ["android", "wp8", "ios"],
    last_cmd: "",
    error_reason: "",
    O2String: function(O) {
        var S = [];
        var J = "";
        if (Object.prototype.toString.apply(O) === '[object Array]') {
            for (var i = 0; i < O.length; i++)
                S.push(O2String(O[i]));
            J = '[' + S.join(',') + ']'
        } else if (Object.prototype.toString.apply(O) === '[object Date]') {
            J = "new Date(" + O.getTime() + ")"
        } else if (Object.prototype.toString.apply(O) === '[object RegExp]' || Object.prototype.toString.apply(O) === '[object Function]') {
            J = O.toString()
        } else if (Object.prototype.toString.apply(O) === '[object Object]') {
            for (var i in O) {
                var tmp = typeof (O[i]) == 'string' ? '"' + O[i] + '"' : (typeof (O[i]) === 'object' ? O2String(O[i]) : O[i]);
                S.push('"' + i + '":' + tmp)
            }
            J = '{' + S.join(',') + '}'
        } else if (Object.prototype.toString.apply(O) === '[object Number]') {
            J = O.toString()
        } else if (Object.prototype.toString.apply(O) === '[object String]') {
            J = O
        }
        ;return J
    },
    mobile_info: {},
    user_call_back: function(obj) {
        fashion.error_reason = "undefined user call back."
    },
    init_cb: function(obj) {},
    mobileInvoke: function(jsonstr) {
        fashion.last_cmd = "mobileInvoke(" + jsonstr + ")";
        var obj = eval("(" + jsonstr + ")");
        if (undefined != typeof (obj.BUSINESSNAME) && "undefined" != typeof (obj.BUSINESSNAME) && "initJS" == obj.BUSINESSNAME && undefined != typeof (obj.OSTYPE) && "undefined" != typeof (obj.OSTYPE)) {
            fashion.mobile_info = obj;
            fashion.init_cb(obj)
        } else {
            fashion.user_call_back(obj)
        }
    },
    set_init_cb: function(func) {
        fashion.init_cb = func
    },
    invokeMobile: function(obj, cb) {
        var arg = fashion.O2String(obj);
        fashion.last_cmd = "invokeMobile" + arg;
        fashion.user_call_back = cb;
        var u = navigator.userAgent;
        if (u.indexOf('Android') > -1 || u.indexOf('Linux') > -1) {
            javascript: sdkInterface.enteryMobile(arg)
        } else if (!!u.match(/\(i[^;]+;( U;)? CPU.+Mac OS X/)) {
            window.location.href = "mobileFunc:" + arg
        } else if (u.indexOf('IEMobile') > -1) {
            window.external.notify(arg)
        } else {
            fashion.error_reason = "娑撳秵鏁幐浣筋嚉閹垮秳缍旂化鑽ょ埠";
            return
        }
    }
};
var mobileInvoke = function(jsonstr) {
    fashion.mobileInvoke(jsonstr)
};
function webapp() {
    var sUserAgent = navigator.userAgent.toLowerCase();
    var bIsIpad = sUserAgent.match(/ipad/i) == "ipad";
    var bIsIphoneOs = sUserAgent.match(/iphone os/i) == "iphone os";
    var bIsMidp = sUserAgent.match(/midp/i) == "midp";
    var bIsUc7 = sUserAgent.match(/rv:1.2.3.4/i) == "rv:1.2.3.4";
    var bIsUc = sUserAgent.match(/ucweb/i) == "ucweb";
    var bIsAndroid = sUserAgent.match(/android/i) == "android";
    var bIsCE = sUserAgent.match(/windows ce/i) == "windows ce";
    var bIsWM = sUserAgent.match(/windows mobile/i) == "windows mobile";
    if (bIsIpad || bIsIphoneOs || bIsMidp || bIsUc7 || bIsUc || bIsAndroid || bIsCE || bIsWM) {
        var browser = {
            versions: function() {
                var u = navigator.userAgent;
                return {
                    mobile: !!u.match(/AppleWebKit.*Mobile.*/),
                    android: u.indexOf('Android') > -1 || u.indexOf('Linux') > -1,
                    qq: u.indexOf("MQQBrowser") > -1,
                }
            }(),
            language: (navigator.browserLanguage || navigator.language).toLowerCase()
        };
        if (browser.versions.mobile) {
            var ua = navigator.userAgent.toLowerCase();
            if (ua.match(/leadeon/i) == "leadeon") {
                return "app"
            }
            ;if (navigator.userAgent.indexOf('UCBrowser') > -1) {
                return "qita"
            }
            ;if (ua.match(/MicroMessenger/i) == "micromessenger") {
                return "weixin"
            } else {
                return "qita"
            }
        }
    } else {
        return "PC"
    }
}
;var isApp = webapp();
function get_APP_p() {
    var userPhone = '';
    var msg = {
        "CODE": 23,
        "BUSINESSNAME": "isLogin"
    };
    fashion.invokeMobile(msg, fun_cb);
    function fun_cb(obj) {
        if (obj.ISLOGIN) {
            var msg = {
                "CODE": 100,
                "BUSINESSNAME": "getUserInfo"
            };
            fashion.invokeMobile(msg, getUserIngo)
        } else {
            var login = {
                "CODE": 22,
                "BUSINESSNAME": "showlogin"
            };
            fashion.invokeMobile(login, showLogin);
            function showLogin(obj) {
                var msg = {
                    "CODE": 100,
                    "BUSINESSNAME": "getUserInfo"
                };
                fashion.invokeMobile(msg, getUserIngo)
            }
        }
    }
    ;function getUserIngo(obj) {
        localStorage.setItem("_userPhone_", obj.USERPHONENUM);
        if (configWT.cooltag[0]()) {
            if (configWT.cooltag[0]().indexOf("http") > -1 && configWT.cooltag[1]().indexOf("http") > -1) {
                $.ajax({
                    type: "get",
                    url: configWT.cooltag[0](),
                    data: {
                        "op": "get",
                        "db": "pied",
                        "key": "mobile_list",
                    },
                    success: function(result) {
                        if (result.val && result.val.length) {
                            for (var i = 0; i < result.val.length; i++) {
                                if (result.val[i] === (obj.USERPHONENUM + "")) {
                                
                                    var s = document.createElement("script");
                                    s.async = true;
                                    s.src = configWT.cooltag[1]();
                                    var s2 = document.getElementsByTagName("script")[0];
                                    s2.parentNode.insertBefore(s, s2);
                                    return true
                                }
                            }
                            
                            return false
                        } else {
                            
                            return false
                        }
                    }
                })
            }
        }
    }
}
;function get_mobile_p(thisMobile) {
    if (configWT.cooltag[0]()) {
        if (configWT.cooltag[0]().indexOf("http") > -1 && configWT.cooltag[1]().indexOf("http") > -1) {
            if (thisMobile) {
                $.ajax({
                    type: "get",
                    url: configWT.cooltag[0](),
                    data: {
                        "op": "get",
                        "db": "pied",
                        "key": "mobile_list",
                    },
                    success: function(result) {
                        if (result.val && result.val.length) {
                            for (var i = 0; i < result.val.length; i++) {
                                if (result.val[i] === (thisMobile + "")) {
                                    
                                    var s = document.createElement("script");
                                    s.async = true;
                                    s.src = configWT.cooltag[1]();
                                    var s2 = document.getElementsByTagName("script")[0];
                                    s2.parentNode.insertBefore(s, s2);
                                    return true
                                }
                            }
                            
                            return false
                        } else {
                            
                            return false
                        }
                    }
                })
            } else {
                return false
            }
        }
    }
}
;function get_t_or_f(thisMobile) {
    if (isApp == "app") {
        return get_APP_p()
    } else {
        return get_mobile_p(thisMobile)
    }
}
;var _tag;
if (!window._tag) {
    function _wt() {}
    _wt.prototype.trackEvent = function() {}
    ;
    _wt.prototype.E = function($h, $i) {
        var e = $h.target || $h.srcElement;
        while (e.tagName && (e.tagName.toLowerCase() != $i.toLowerCase())) {
            e = e.parentElement || e.parentNode;
            e = e || {}
        }
        return e
    }
    ;
    _wt.prototype.P = function($h) {
        var x = $h.clientX;
        var y = $h.clientY;
        $j = (document.documentElement != undefined && document.documentElement.clientHeight != 0) ? document.documentElement : document.body;
        var $k = window.pageXOffset == undefined ? $j.scrollLeft : window.pageXOffset;
        var $l = window.pageYOffset == undefined ? $j.scrollTop : window.pageYOffset;
        return (x + $k) + "x" + (y + $l)
    }
    ;
    _wt.prototype.N = function($h) {
        var id = "";
        var $m = "";
        var $c = ["div", "table"];
        var $n = $c.length;
        var i, e, $o;
        for (i = 0; i < $n; i++) {
            $o = $c[i];
            if ($o.length) {
                e = this.E($h, $o);
                id = (e.getAttribute && e.getAttribute("id")) ? e.getAttribute("id") : "";
                $m = e.className || "";
                if (id.length || $m.length) {
                    break
                }
            }
        }
        return id.length ? id : $m
    }
    ;
    Function.prototype.wtbind = function($p) {
        var $q = this;
        var $r = function() {
            return $q.apply($p, arguments)
        };
        return $r
    }
    ;
    _wt.prototype.dcsMultiTrack = function() {
        if (window.Webtrends) {
            Webtrends.multiTrack({
                "argsa": arguments,
                delayTime: 100
            })
        }
    }
    ;
    _wt.prototype.setMobile = function(mobile) {
        var thismobile = mobile || "";
        if (thismobile) {
            if (is_mobile(thismobile)) {
                if (thismobile.length > 11 && is_mobile(thismobile.slice(-11))) {
                    thismobile = thismobile.slice(-11)
                }
                thismobile = encode_mobile(thismobile);
                setWTCookie(thismobile);
                window.Webtrends.dcss.dcsobj_0.WT.mobile = thismobile
            } else {
                if (thismobile.indexOf("-") > -1 && is_mobile(decode_mobile(thismobile))) {
                    setWTCookie(thismobile);
                    window.Webtrends.dcss.dcsobj_0.WT.mobile = thismobile
                } else {
                    thismobile = ""
                }
            }
        }
        if (window.Webtrends) {
            return thismobile
        } else {
            return ""
        }
    }
    ;
    _tag = new _wt()
}
window.webtrendsAsyncInit = function() {
    var dcs = new Webtrends.dcs().init({
        domain: configWT.domain,
        dcsid: configWT.dcsid,
        fpcdom: configWT.fpc,
        fpc: "WT_FPC",
        timezone: 8,
        i18n: true,
        dcsdelay: 500,
        plugins: {}
    });
    dcs.WT.branch = configWT.branch;
    var thisNodeId = window.location.host + window.location.pathname + window.location.hash.split("?")[0];
    dcs.WT.nodeId = hex_md5(thisNodeId);
    setTimeout(function() {
        dcs.track()
    }, 500)
}
;
function is_mobile(mobile) {
    if (mobile.length > 11) {
        mobile = mobile.slice(-11)
    }
    var reg = /^(\+[0-9]{2,}-?)?1[0-9]{10}$/;
    return reg.test(mobile)
}
;function get_a_random() {
    var a = new Array("0","1","2","3","4","5","6","7","8","9","a","b","c","d","e","f");
    return String(a[parseInt(Math.random() * (15 + 1), 10)])
}
function pre_fix_integer(num, n) {
    return (Array(n).join(0) + num).slice(-n)
}
function encode_mobile(mobile) {
    if (is_mobile(mobile)) {
        var key = "abcdef";
        var mobile = String(mobile);
        mobile = mobile.substring(0, 2) + get_a_random() + get_a_random() + mobile.substring(2, 5) + get_a_random() + get_a_random() + mobile.substring(5, 8) + get_a_random() + mobile.substring(8, 11);
        var m1 = String(parseInt("0x" + String(mobile.substring(0, 4))) ^ key);
        var m2 = String(parseInt("0x" + String(mobile.substring(4, 8))) ^ key);
        var m3 = String(parseInt("0x" + String(mobile.substring(8, 12))) ^ key);
        var m4 = String(parseInt("0x" + String(mobile.substring(12, 16))) ^ key);
        return m3 + "-" + m4 + "-" + m1 + "-" + m2
    } else {
        return mobile
    }
}
function decode_mobile(str) {
    var key = "abcdef";
    str = str.split("-");
    var m3 = pre_fix_integer(Number(str[0] ^ key).toString(16), 4);
    var m4 = pre_fix_integer(Number(str[1] ^ key).toString(16), 4);
    var m1 = pre_fix_integer(Number(str[2] ^ key).toString(16), 4);
    var m2 = pre_fix_integer(Number(str[3] ^ key).toString(16), 4);
    var m5 = m1 + m2 + m3 + m4;
    return m5.substring(0, 2) + m5.substring(4, 7) + m5.substring(9, 12) + m5.substring(13, 17)
}
function Trim_udbac_shaggy(str) {
    if (str == "" || str == undefined) {
        return ""
    }
    var result = str.replace(/\s+/g, "");
    return result
}
function getSrc(src) {
    if (src) {
        var img_data = src.split("/");
        if (img_data.length > 0) {
            var img_list = img_data[img_data.length - 2] + "_" + img_data[img_data.length - 1].split(".")[0];
            return img_list
        }
    }
}
function splitPath(href) {
    var now_url = "", path_url = "", path_event = "", true_url;
    if (href) {
        now_url = href
    } else {
        now_url = window.location.href
    }
    if (now_url.indexOf("redirect_uri") != -1) {
        true_url = now_url.split("?")[1];
        var false_url_a = true_url.split("&");
        for (var j = 0; j < false_url_a.length; j++) {
            if (false_url_a[j].indexOf("redirect_uri") != -1) {
                var re_url = unescape(false_url_a[j].replace("redirect_uri=", ""));
                path_url = re_url.split("?")[0]
            }
        }
    } else {
        path_url = now_url.split("?")[0]
    }
    if (path_url) {
        var path_data = path_url.split("/");
        if (path_data) {
            path_event = (path_data.length > 0 ? path_data[path_data.length - 1] : "") + "_" + (path_data.length > 1 ? path_data[path_data.length - 2] : "");
            return path_event || ""
        }
    }
}
function getWTCookie(objName) {
    var arrStr = document.cookie.split("; ");
    for (var i = 0; i < arrStr.length; i++) {
        var temp = arrStr[i].split("=");
        if (temp[0] == objName) {
            return decodeURI(temp[1])
        }
    }
}
function getMobile() {
    var mobile = "";
    var metas = window.parent.document.getElementsByTagName("meta");
    for (i = 0; i < metas.length; i++) {
        if (metas[i].getAttribute("name") == "WT.mobile") {
            mobile = metas[i].getAttribute("content");
            if (mobile.length > 11 && mobile.indexOf("-") <= -1) {
                mobile = mobile.slice(-11)
            }
            if (is_mobile(mobile)) {
                mobile = encode_mobile(mobile)
            } else {
                if (is_mobile(decode_mobile(mobile))) {
                    mobile = mobile
                } else {
                    mobile = ""
                }
            }
            metas[i].setAttribute("content", mobile)
        }
    }
    if (mobile) {
        if (is_mobile(mobile)) {
            setWTCookie(encode_mobile(mobile))
        } else {
            setWTCookie(mobile)
        }
    } else {
        mobile = document.cookie.replace(/(?:(?:^|.*;\s*)mobile\s*\=\s*([^;]*).*$)|^.*$/, "$1");
        if (mobile) {
            if (is_mobile(mobile)) {
                mobile = encode_mobile(mobile)
            } else {
                mobile = mobile
            }
        }
    }
    if (window.Webtrends.dcss.dcsobj_0) {
        window.Webtrends.dcss.dcsobj_0.WT.mobile = mobile
    }
    return mobile
}
;function setWTCookie(mobile) {
    var exp = new Date();
    exp.setTime(exp.getTime() + 365 * 60 * 24 * 60 * 1000);
    document.cookie = "mobile=" + mobile + ";path=/;domain=" + window.location.host.split(":")[0] + ";expires=" + exp.toGMTString()
}
function mobileToFlag(argMobile) {
    var mobile = getMobile();
    if (!mobile) {
        try {
            mobile = localStorage.getItem("_userPhone_")
        } catch (err) {}
    }
    if (mobile) {
        if (is_mobile(mobile)) {
            if (configWT.mobileFlag) {
                mobile = encode_mobile(mobile)
            }
        } else {
            if (is_mobile(decode_mobile(mobile))) {
                if (!configWT.mobileFlag) {
                    mobile = decode_mobile(mobile)
                }
            } else {
                mobile = ""
            }
        }
    }
    if (!mobile) {
        if (argMobile) {
            if (is_mobile(argMobile)) {
                if (configWT.mobileFlag) {
                    mobile = encode_mobile(argMobile)
                } else {
                    mobile = argMobile;
                }
            } else {
                if (is_mobile(decode_mobile(argMobile))) {
                    if (!configWT.mobileFlag) {
                        mobile = decode_mobile(argMobile)
                    } else {
                        mobile = argMobile
                    }
                } else {
                    mobile = ""
                }
            }
        } else {
            mobile = ""
        }
    }
    if (mobile) {
        if (is_mobile(mobile)) {
            if (window.Webtrends.dcss.dcsobj_0) {
                window.Webtrends.dcss.dcsobj_0.WT.mobile = mobile
            }
            setWTCookie(encode_mobile(mobile))
        } else {
            if (window.Webtrends.dcss.dcsobj_0) {
                window.Webtrends.dcss.dcsobj_0.WT.mobile = decode_mobile(mobile)
            }
            setWTCookie(mobile)
        }
    }
    ;return mobile
}
;var n = void 0;
(function(i, j, k, l) {
    function m(a) {
        if (a) {
            if (!a.forEach)
                a.forEach = function(a, c) {
                    for (var e = c || window, d = 0, g = this.length; d < g; ++d)
                        a.call(e, this[d], d, this)
                }
                ;
            if (!a.filter)
                a.filter = function(a, c) {
                    for (var e = c || window, d = [], g = 0, h = this.length; g < h; ++g)
                        a.call(e, this[g], g, this) && d.push(this[g]);
                    return d
                }
                ;
            if (!a.indexOf)
                a.indexOf = function(a) {
                    for (var c = 0; c < this.length; ++c)
                        if (this[c] === a)
                            return c;
                    return -1
                }
        }
        return a
    }
    if (!i.Ba || !i.Ba.zb) {
        var d = {
            zb: !0,
            e: {},
            plugins: {},
            hb: 0,
            f: {},
            addEventListener: i.addEventListener ? function(a, b, c) {
                a.addEventListener && a.addEventListener(b, c, !1)
            }
            : function(a, b, c) {
                a.attachEvent && a.attachEvent("on" + b, c, !1)
            }
            ,
            h: {},
            version: "",
            i: {},
            pb: !1,
            t: 500,
            $: function() {
                if (/MSIE ([0-9]{1,}[.0-9]{0,})/.exec(k.userAgent) != null)
                    d.da = parseFloat(RegExp.$1);
                if (l.search)
                    d.i = d.pa(l.search);
                if (i.webtrendsAsyncInit && !i.webtrendsAsyncInit.hasRun)
                    i.webtrendsAsyncInit(),
                    i.webtrendsAsyncInit.hasRun = !0;
                d.addEventListener(i, "load", function() {
                    d.pb = !0
                })
            },
            g: function(a) {
                return Object.prototype.toString.call(a) === "[object Function]"
            },
            qb: function(a) {
                var b = [], c;
                for (c in a)
                    a.hasOwnProperty(c) && a[c] != "" && a[c] != n && typeof a[c] != "function" && b.push({
                        k: c,
                        v: a[c]
                    });
                return b
            },
            extend: function(a, b, c) {
                for (var e in b)
                    if (c || typeof a[e] === "undefined")
                        a[e] = b[e];
                return a
            },
            find: function(a) {
                if (!d.wa)
                    d.wa = d.nb();
                return d.wa(a)
            },
            nb: function() {
                var a = /MSIE (\d+)/.exec(k.userAgent)
                  , a = a ? a[1] : 99;
                if (j.querySelectorAll && j.body && a > 8) {
                    var b = j.body;
                    return function(a) {
                        return b.querySelectorAll(a)
                    }
                }
                if (i.jQuery)
                    return i.jQuery.find;
                if (i.Sizzle)
                    return i.Sizzle;
                if (i.YAHOO && YAHOO.za && YAHOO.za.Aa)
                    return YAHOO.za.Aa.Nb;
                if ("qwery"in i)
                    return qwery;
                i.YUI && YUI().Pb("node", function(a) {
                    return a.all
                });
                return j.querySelectorAll ? (b = j.body) ? function(a) {
                    return b.querySelectorAll(a)
                }
                : function() {
                    return []
                }
                : function() {
                    return []
                }
            },
            pa: function(a) {
                var a = a.split(/[&?]/g)
                  , b = {};
                try {
                    for (var c = 0, e = a.length; c < e; ++c) {
                        var d = a[c].match(/^([^=]+)(?:=([\s\S]*))?/);
                        if (d && d[1]) {
                            var g = "";
                            try {
                                g = decodeURIComponent(d[1])
                            } catch (h) {
                                try {
                                    g = unescape(d[1])
                                } catch (j) {
                                    g = d[1]
                                }
                            }
                            var i = "";
                            try {
                                i = decodeURIComponent(d[2])
                            } catch (k) {
                                try {
                                    i = unescape(d[2])
                                } catch (l) {
                                    i = d[2]
                                }
                            }
                            b[g] ? (b[g] = [b[g]],
                            b[g].push(i)) : b[g] = i
                        }
                    }
                } catch (m) {}
                return b
            },
            aa: function(a, b, c) {
                arguments.length < 2 && (b = !0);
                var e = j.createElement("script");
                e.type = "text/javascript";
                e.async = b;
                e.src = a;
                var d = j.getElementsByTagName("script")[0];
                d.parentNode.insertBefore(e, d)
            },
            V: function(a, b) {
                var c = a.target || a.srcElement;
                if (typeof b == "string") {
                    var e = b
                      , b = {};
                    b[e.toUpperCase()] = 1
                }
                for (; c && c.tagName && !b[c.tagName.toUpperCase()]; )
                    c = c.parentElement || c.parentNode;
                return c
            },
            fa: function(a) {
                return typeof encodeURIComponent == "function" ? encodeURIComponent(a) : escape(a)
            },
            sa: function(a) {
                var o = a;
                if (typeof (arguments[0]) == "string") {
                    o = {
                        'argsa': Array.prototype.slice.call(arguments)
                    }
                }
                for (var b in d.e)
                    d.e[b].ha(o);
                return !1
            },
            Q: function(a, b, c) {
                b || (b = "collect");
                c ? d.D("transform." + b, a, c) : d.D("transform." + b, a);
                return this
            },
            D: function(a, b, c) {
                function e(b, c) {
                    d.h[a][b.n] || (d.h[a][b.n] = m([]));
                    d.h[a][b.n].push(c)
                }
                if (a && b && a != "" && d.g(b)) {
                    a === "wtmouseup" && (a = "wtmouse");
                    if (a === "wtmouse" && !d.ta) {
                        var f = /MSIE (\d+)/.exec(k.userAgent);
                        d.addEventListener(j, (f ? f[1] : 99) >= 8 ? "mousedown" : "mouseup", function(b) {
                            if (!b)
                                b = window.event;
                            d.Pa(a, {
                                event: b
                            })
                        });
                        d.ta = !0
                    }
                    d.h[a] || (d.h[a] = {});
                    if (c)
                        e(c, b);
                    else
                        for (var g in d.e)
                            e(d.e[g], b)
                }
            },
            Pa: function(a, b) {
                for (var c in d.e)
                    d.fireEvent(a, d.e[c], b)
            },
            Ca: function(a, b, c, e) {
                if (typeof b === "function")
                    return b.onetime ? (c.push(b),
                    !0) : (b(a, e),
                    !1)
            },
            fireEvent: function(a, b, c) {
                var e = m([]);
                if (d.h[a] && d.h[a][b.n]) {
                    a = d.h[a][b.n];
                    if (!a.length)
                        return;
                    for (var f = a.length - 1; f >= 0; f--)
                        d.Ca(b, a[f], e, c) && a.pop()
                }
                e.forEach(function(a) {
                    a(b, c)
                })
            },
            ca: function(a, b) {
                var c = !1, e;
                for (e in d.e) {
                    var f = d.e[e];
                    a in f.plugins && (c = !0,
                    f.ca(a, b))
                }
                c || b({
                    Mb: !0
                })
            },
            T: function(a, b) {
                for (var c = j.cookie.split("; "), e = [], d = 0, g = 0, h = a.length, p = c.length, g = 0; g < p; g++) {
                    var i = c[g];
                    i.substring(0, h + 1) == a + "=" && (e[d++] = i)
                }
                c = e.length;
                if (c > 0) {
                    d = 0;
                    if (c > 1 && a == b) {
                        p = new Date(0);
                        for (g = 0; g < c; g++)
                            i = new Date(parseInt(this.Wa(e[g], "lv"))),
                            i > p && (p.setTime(i.getTime()),
                            d = g)
                    }
                    return unescape(e[d].substring(h + 1))
                } else
                    return null
            },
            Wa: function(a, b, c) {
                a = a.split(c || ":");
                for (c = 0; c < a.length; c++) {
                    var e = a[c].split("=");
                    if (b == e[0])
                        return e[1]
                }
                return null
            }
        }
          , q = d.fireEvent
          , r = d.D;
        d.b = function() {
            this.na = i.RegExp ? /dcs(uri)|(ref)|(aut)|(met)|(sta)|(sip)|(pro)|(byt)|(dat)|(p3p)|(cfg)|(redirect)|(cip)/i : "";
            this.va = {};
            this.plugins = this.plugins = {};
            this.d = this.WT = {};
            this.j = this.DCS = {};
            this.q = this.DCSext = {};
            this.n = this.dcssID = "dcsobj_" + d.hb++;
            this.images = this.images = [];
            this.ma = this.errors = [];
            this.a = this.FPCConfig = {};
            this.c = this.TPCConfig = {};
            this.images = [];
            this.w = [];
            this.Eb = [];
            this.l = [];
            this.N = [];
            this.P = "";
            this.ba = this.p = 0;
            this.X = this.oa = "";
            this.ta = !1;
            return this
        }
        ;
        d.b.prototype = {
            $: function(a) {
                function b(b, c) {
                    return a.hasOwnProperty(b) ? a[b] : c
                }
                function c(a, b, c) {
                    return !a ? c : a.hasOwnProperty(b) ? a[b] : c
                }
                this.Gb = a;
                this.I = b("errorlogger", function() {});
                this.gb = this.dcsid = a.dcsid;
                this.L = this.queue = b("queue", []);
                this.domain = this.domain = b("domain", "statse.webtrendslive.com");
                this.Bb = this.timezone = b("timezone", -8);
                this.enabled = this.enabled = b("enabled", !0);
                this.Z = this.i18n = b("i18n", !0);
                this.va = i.RegExp ? this.Z ? {
                    "%25": /\%/g,
                    "%26": /\&/g,
                    "%23": /\#/g
                } : {
                    "%09": /\t/g,
                    "%20": / /g,
                    "%23": /\#/g,
                    "%26": /\&/g,
                    "%2B": /\+/g,
                    "%3F": /\?/g,
                    "%5C": /\\/g,
                    "%22": /\"/g,
                    "%7F": /\x7F/g,
                    "%A0": /\xA0/g
                } : "";
                if (a.metanames)
                    this.ra = m(a.metanames.toLowerCase().split(","));
                i.webtrendsAsyncLoad && typeof i.webtrendsAsyncLoad === "function" && !b("privateFlag", !1) && d.D("onready", window.webtrendsAsyncLoad, this);
                this.M = this.vtid = b("vtid", n);
                this.ua = b("paidsearchparams", "gclid");
                this.yb = this.splitvalue = b("splitvalue", "");
                d.t = a.dcsdelay || d.t;
                this.ib = this.delayAll = b("delayAll", !1);
                this.K = this.preserve = b("preserve", !0);
                this.w = m(b("navigationtag", "div,table").toLowerCase().split(","));
                this.l = b("onsitedoms", "");
                if (!d.g(this.l.test))
                    this.l = m(this.l.toLowerCase().split(",")),
                    this.l.forEach(function(a, b, c) {
                        c[b] = a.replace(/^\s*/, "").replace(/\s*$/, "")
                    });
                this.N = m(b("downloadtypes", "xls,doc,pdf,txt,csv,zip,docx,xlsx,rar,gzip").toLowerCase().split(","));
                this.N.forEach(function(a, b, c) {
                    c[b] = a.replace(/^\s*/, "").replace(/\s*$/, "")
                });
                if (b("adimpressions", !1))
                    this.P = b("adsparam", "WT.ac");
                this.a.enabled = this.FPCConfig.enabled = c(a.FPCConfig, "enabled", !0);
                this.a.domain = this.FPCConfig.domain = c(a.FPCConfig, "domain", b("fpcdom", ""));
                this.a.name = this.FPCConfig.name = c(a.FPCConfig, "name", b("fpc", "WT_FPC"));
                this.a.u = this.FPCConfig.expiry = c(a.FPCConfig, "expires", b("cookieexpires", 63113851500));
                this.a.u = this.a.u < 63113851500 ? this.a.u : 63113851500;
                this.a.kb = new Date(this.getTime() + this.a.u);
                this.a.wb = this.a.u === 0;
                this.c.enabled = this.TPCConfig.enabled = c(a.TPCConfig, "enabled", !b("disablecookie", !1));
                this.c.R = this.TPCConfig.cfgType = c(a.TPCConfig, "cfgType", !this.c.enabled ? "1" : "");
                if (a.cookieTypes)
                    if (a.cookieTypes.toLowerCase() === "none")
                        this.a.enabled = !1,
                        this.c.enabled = !1,
                        this.c.R = "1";
                    else if (a.cookieTypes.toLowerCase() === "firstpartyonly")
                        this.a.enabled = !0,
                        this.c.enabled = !1,
                        this.c.R = "1";
                    else if (a.cookieTypes.toLowerCase() === "all")
                        this.a.enabled = !0,
                        this.c.enabled = !0,
                        this.c.R = c(a.TPCConfig, "cfgType", "");
                this.Jb = this.fpc = this.a.name;
                this.Kb = this.fpcdom = this.a.domain;
                this.Ib = this.cookieExp = this.a.u;
                m(b("pageEvents", [])).forEach(function(b) {
                    this.Db = a[b.toLowerCase()] = !0
                });
                b("offsite", !1) && this.Ma();
                b("download", !1) && this.Ka();
                b("anchor", !1) && this.Ja();
                b("javascript", !1) && this.La();
                b("rightclick", !1) && this.Na();
                b("privateFlag", !1) || (d.e[this.n] = this);
                this.plugins = a.plugins || {};
                this.Fa();
                d.f[this.domain] || (d.f[this.domain] = "");
                !b("privateFlag", !1) && this.a.enabled && this.Ya(this.n);
                this.F();
                return this
            },
            Fa: function() {
                for (var a in this.plugins) {
                    var b = this.plugins[a];
                    if (!d.plugins[a]) {
                        d.plugins[a] = b;
                        var c = b.src;
                        d.g(c) ? i.setTimeout(function(a) {
                            return function() {
                                a()
                            }
                        }(c), 1) : d.aa(c, !1)
                    }
                    if (!b.async) {
                        var e = this;
                        b.loaded = !1;
                        this.p++;
                        b.Qb && this.ba++;
                        b.timeout && i.setTimeout(function(a) {
                            return function() {
                                if (!a.loaded)
                                    a.Ab = !0,
                                    e.p--,
                                    e.F()
                            }
                        }(b), b.timeout)
                    }
                }
            },
            Za: function(a) {
                if (typeof a != "undefined")
                    !d.f[this.domain] && a.gTempWtId && (d.f[this.domain] = a.gTempWtId),
                    this.X = a.gTempWtId,
                    !d.f[this.domain] && a.gWtId && (d.f[this.domain] = a.gWtId),
                    this.oa = a.gWtAccountRollup;
                this.p--;
                this.F()
            },
            Ya: function(a) {
                return j.cookie.indexOf(this.a.name + "=") == -1 && j.cookie.indexOf("WTLOPTOUT=") == -1 && this.c.enabled ? !1 : !0
            },
            ca: function(a, b) {
                var c = this.plugins[a];
                if (c)
                    d.g(b) && (this.tb() ? b(this, c) : r("pluginsLoaded", function(a, b, c) {
                        function d() {
                            a(b, c)
                        }
                        d.onetime = !0;
                        return d
                    }(b, this, c), this)),
                    c.loaded = !0,
                    !c.async && !c.Ab && this.p--;
                this.F()
            },
            vb: function() {
                this.ba--;
                this.F()
            },
            tb: function() {
                return this.p <= 0
            },
            F: function() {
                if (this.p <= 0) {
                    if (!this.Ea)
                        q("pluginsLoaded", this),
                        this.Ea = !0;
                    this.ba <= 0 && this.xb()
                }
            },
            xb: function() {
                if (!this.Ga)
                    q("onready", this),
                    this.ob(),
                    this.ub(),
                    this.Ga = !0
            },
            ob: function() {
                for (var a = 0; a < this.L.length; a++)
                    this.ka(this.L[a]);
                this.L = []
            },
            ub: function() {
                var a = this;
                this.L.push = function(b) {
                    a.ka(b)
                }
            },
            Q: function(a, b) {
                d.Q(a, b, this)
            },
            r: function(a, b) {
                var c = this
                  , e = d.extend({
                    domEvent: "click",
                    callback: n,
                    argsa: [],
                    args: {},
                    delayTime: n,
                    transform: n,
                    filter: n,
                    actionElems: {
                        A: 1,
                        INPUT: 1,
                        BUTTON: 1
                    },
                    finish: n
                }, b, !0);
                r("wtmouse", function(b, g) {
                    c.Oa(c, a, d.extend(g, e, !0))
                }, c);
                return this
            },
            xa: function(a, b, c, e) {
                b.element = c;
                if (e === "form" || e === "input" || e === "button")
                    b.domEvent = "submit";
                a.ea(b)
            },
            Oa: function(a, b, c) {
                var e = d.find;
                if (e && c.event && c.actionElems) {
                    var f = d.V(c.event, c.actionElems)
                      , g = f.tagName ? f.tagName.toLowerCase() : "";
                    if (b.toUpperCase()in c.actionElems && b.toUpperCase() === g.toUpperCase())
                        return this.xa(a, c, f, g);
                    if ((b = e(b)) && f && b && b.length)
                        for (e = 0; e < b.length; e++)
                            if (b[e] === f) {
                                this.xa(a, c, f, g);
                                break
                            }
                }
            },
            W: function(a, b) {
                var c = m(j.cookie.split("; ")).filter(function(b) {
                    return b.indexOf(a + "=") != -1
                })[0];
                if (!c || c.length < a.length + 1)
                    return !1;
                m(c.split(a + "=")[1].split(":")).forEach(function(a) {
                    a = a.split("=");
                    b[a[0]] = a[1]
                });
                return !0
            },
            T: function(a) {
                return d.T(a, this.a.name)
            },
            cb: function(a, b, c) {
                var e = []
                  , b = d.qb(b);
                m(b).forEach(function(a) {
                    e.push(a.k + "=" + a.v)
                });
                e = e.sort().join(":");
                j.cookie = a + "=" + e + c
            },
            Ta: function(a, b, c) {
                a += "=";
                a += "; expires=expires=Thu, 01 Jan 1970 00:00:01 GMT";
                a += "; path=" + b;
                a += c ? ";domain=" + c : "";
                document.cookie = a
            },
            $a: function(a, b, c, d) {
                var f = {};
                return this.W(a, f) ? b == f.id && c == f.lv && d == f.ss ? 0 : 3 : 2
            },
            Xa: function() {
                var a = {};
                this.W(this.a.name, a);
                return a
            },
            Va: function() {
                if (j.cookie.indexOf("WTLOPTOUT=") == -1)
                    if (this.d.ce = !this.a.enabled && !this.c.enabled ? "0" : this.a.enabled && !this.c.enabled ? "1" : "2",
                    this.a.enabled) {
                        var a = this.d
                          , b = this.a.name
                          , c = new Date
                          , e = c.getTimezoneOffset() * 6E4 + this.Bb * 36E5;
                        c.setTime(c.getTime() + e);
                        var f = new Date(c.getTime());
                        a.co_f = a.vtid = a.vtvs = a.vt_f = a.vt_f_a = a.vt_f_s = a.vt_f_d = a.vt_f_tlh = a.vt_f_tlv = "";
                        var g = {};
                        if (this.W(b, g)) {
                            var h = g.id
                              , p = parseInt(g.lv)
                              , i = parseInt(g.ss);
                            if (h == null || h == "null" || isNaN(p) || isNaN(i))
                                return;
                            a.co_f = h;
                            h = new Date(p);
                            a.vt_f_tlh = Math.floor((h.getTime() - e) / 1E3);
                            f.setTime(i);
                            if (c.getTime() > h.getTime() + 18E5 || c.getTime() > f.getTime() + 288E5)
                                a.vt_f_tlv = Math.floor((f.getTime() - e) / 1E3),
                                f.setTime(c.getTime()),
                                a.vt_f_s = "1";
                            if (c.getDate() != h.getDate() || c.getMonth() != h.getMonth() || c.getFullYear() != h.getFullYear())
                                a.vt_f_d = "1"
                        } else {
                            if (this.X.length)
                                a.co_f = d.f[this.domain].length ? d.f[this.domain] : this.X,
                                a.vt_f = "1";
                            else if (d.f[this.domain].length)
                                a.co_f = d.f[this.domain];
                            else {
                                a.co_f = "2";
                                i = c.getTime().toString();
                                for (h = 2; h <= 32 - i.length; h++)
                                    a.co_f += Math.floor(Math.random() * 16).toString(16);
                                a.co_f += i;
                                a.vt_f = "1"
                            }
                            this.oa.length == 0 && (a.vt_f_a = "1");
                            a.vt_f_s = a.vt_f_d = "1";
                            a.vt_f_tlh = a.vt_f_tlv = "0"
                        }
                        a.co_f = escape(a.co_f);
                        a.vtid = typeof this.M == "undefined" ? a.co_f : this.M || "";
                        a.vtvs = (f.getTime() - e).toString();
                        e = (this.a.wb ? "" : "; expires=" + this.a.kb.toGMTString()) + "; path=/" + (this.a.domain != "" ? "; domain=" + this.a.domain : "");
                        c = c.getTime().toString();
                        f = f.getTime().toString();
                        g.id = a.co_f;
                        g.lv = c;
                        g.ss = f;
                        this.cb(b, g, e);
                        b = this.$a(b, a.co_f, c, f);
                        var thisCookie = document.cookie;
                        var thisCookieArr = thisCookie.split(";");
                        var currentId = "";
                        var currentTime = "";
                        for (var i = 0; i < thisCookieArr.length; i++) {
                            if (thisCookieArr[i].indexOf("WT_FPC=") > -1) {
                                if (currentTime) {
                                    if (Number(currentTime) < Number(thisCookieArr[i].split(":")[1].split("=")[1])) {
                                        currentTime = thisCookieArr[i].split(":")[1].split("=")[1];
                                        currentId = thisCookieArr[i].split(":")[0].split("id=")[1]
                                    }
                                } else {
                                    currentTime = thisCookieArr[i].split(":")[1].split("=")[1];
                                    currentId = thisCookieArr[i].split(":")[0].split("id=")[1]
                                }
                            }
                        }
                        if (b != 0) {
                            a.co_f = currentId;
                            a.vtvs = a.vt_f_s = a.vt_f_d = a.vt_f_tlh = a.vt_f_tlv = "",
                            typeof this.M == "undefined" && (a.vtid = ""),
                            a.vt_f = a.vt_f_a = b
                        }
                        ;
                    } else
                        this.d.vtid = this.M ? this.M : "",
                        this.Ta(this.a.name, "/", this.a.domain)
            },
            Cb: function() {
                try {
                    var a;
                    arguments && arguments.length > 1 ? a = {
                        argsa: Array.prototype.slice.call(arguments)
                    } : arguments.length === 1 && (a = arguments[0]);
                    typeof a === "undefined" && (a = {
                        element: n,
                        event: n,
                        Fb: []
                    });
                    typeof a.argsa === "undefined" && (a.argsa = []);
                    this.la("collect", a);
                    return this
                } catch (b) {
                    this.ma.push(b),
                    this.I(b)
                }
            },
            ha: function(a) {
                a && a.length > 1 && (a = {
                    argsa: Array.prototype.slice.call(arguments)
                });
                this.ea(a)
            },
            ea: function(a) {
                try {
                    typeof a === "undefined" && (a = {});
                    this.la("multitrack", a);
                    if (a.delayTime) {
                        var b = Number(a.delayTime);
                        this.ya(isNaN(b) ? d.t : b)
                    } else
                        this.ib && this.ya(d.t);
                    return !1
                } catch (c) {
                    this.ma.push(c),
                    this.I(c)
                }
            },
            Ra: function() {
                this.j = {};
                this.d = {};
                this.q = {};
                arguments.length % 2 == 0 && this.U(arguments)
            },
            U: function(a) {
                if (a)
                    for (var b = 0, c = a.length; b < c; b += 2)
                        a[b].indexOf("WT.") == 0 ? this.d[a[b].substring(3)] = a[b + 1] : a[b].indexOf("DCS.") == 0 ? this.j[a[b].substring(4)] = a[b + 1] : a[b].indexOf("DCSext.") == 0 && (this.q[a[b].substring(7)] = a[b + 1])
            },
            eb: function(a) {
                var b, c;
                if (this.K) {
                    this.C = [];
                    for (var d = 0, f = a.length; d < f; d += 2)
                        c = a[d],
                        c.indexOf("WT.") == 0 ? (b = c.substring(3),
                        this.C.push(c, this.d[b] || "")) : c.indexOf("DCS.") == 0 ? (b = c.substring(4),
                        this.C.push(c, this.j[b] || "")) : c.indexOf("DCSext.") == 0 && (b = c.substring(7),
                        this.C.push(c, this.q[b] || ""))
                }
            },
            bb: function() {
                if (this.K)
                    this.U(this.C),
                    this.C = []
            },
            fb: function() {
                var a = new Date
                  , b = this
                  , c = this.d
                  , e = this.j;
                c.tz = parseInt(a.getTimezoneOffset() / 60 * -1) || "0";
                c.bh = a.getHours() || "0";
                c.ul = k.language || k.userLanguage;
                if (typeof screen == "object")
                    c.cd = k.appName == "Netscape" ? screen.pixelDepth : screen.colorDepth,
                    c.sr = screen.width + "x" + screen.height;
                typeof k.javaEnabled() == "boolean" && (c.jo = k.javaEnabled() ? "Yes" : "No");
                j.title && (c.ti = i.RegExp ? j.title.replace(RegExp("^" + l.protocol + "//" + l.hostname + "\\s-\\s"), "") : j.title);
                c.js = "Yes";
                c.jv = function() {
                    var a = navigator.userAgent.toLowerCase()
                      , b = parseInt(navigator.appVersion)
                      , c = a.indexOf("mac") != -1
                      , d = a.indexOf("firefox") != -1
                      , e = a.indexOf("firefox/0.") != -1
                      , f = a.indexOf("firefox/1.0") != -1
                      , g = a.indexOf("firefox/1.5") != -1
                      , h = a.indexOf("firefox/2.0") != -1
                      , j = !d && a.indexOf("mozilla") != -1 && a.indexOf("compatible") == -1
                      , i = a.indexOf("msie") != -1 && a.indexOf("opera") == -1
                      , k = i && b == 4 && a.indexOf("msie 4") != -1
                      , i = i && !k
                      , l = a.indexOf("opera 5") != -1 || a.indexOf("opera/5") != -1
                      , m = a.indexOf("opera 6") != -1 || a.indexOf("opera/6") != -1
                      , a = a.indexOf("opera") != -1 && !l && !m
                      , o = "1.1";
                    d && !e && !f & !g & !h ? o = "1.8" : h ? o = "1.7" : g ? o = "1.6" : e || f || j && b >= 5 || a ? o = "1.5" : c && i || m ? o = "1.4" : i || j && b == 4 || l ? o = "1.3" : k && (o = "1.2");
                    return o
                }();
                c.ct = "unknown";
                if (j.body && j.body.addBehavior)
                    try {
                        j.body.addBehavior("#default#clientCaps"),
                        c.ct = j.body.Hb || "unknown",
                        j.body.addBehavior("#default#homePage"),
                        c.hp = j.body.Lb(location.href) ? "1" : "0"
                    } catch (f) {
                        b.I(f)
                    }
                var g = 0
                  , h = 0;
                if (typeof i.innerWidth == "number")
                    g = i.innerWidth,
                    h = i.innerHeight;
                else if (j.documentElement && (j.documentElement.clientWidth || j.documentElement.clientHeight))
                    g = j.documentElement.clientWidth,
                    h = j.documentElement.clientHeight;
                else if (j.body && (j.body.clientWidth || j.body.clientHeight))
                    g = j.body.clientWidth,
                    h = j.body.clientHeight;
                c.bs = g + "x" + h;
                c.fv = function() {
                    var a;
                    if (i.ActiveXObject)
                        for (a = 15; a > 0; a--)
                            try {
                                return new ActiveXObject("ShockwaveFlash.ShockwaveFlash." + a),
                                a + ".0"
                            } catch (c) {
                                b.I(c)
                            }
                    else if (k.plugins && k.plugins.length)
                        for (a = 0; a < k.plugins.length; a++)
                            if (k.plugins[a].name.indexOf("Shockwave Flash") != -1)
                                return k.plugins[a].description.split(" ")[2];
                    return "Not enabled"
                }();
                c.slv = function() {
                    var a = "Not enabled";
                    try {
                        k.userAgent.indexOf("MSIE") != -1 ? new ActiveXObject("AgControl.AgControl") && (a = "Unknown") : k.plugins["Silverlight Plug-In"] && (a = "Unknown")
                    } catch (c) {
                        b.I(c)
                    }
                    if (a != "Not enabled") {
                        var d, e, f;
                        if (typeof Silverlight == "object" && typeof Silverlight.qa == "function") {
                            for (d = 9; d > 0; d--) {
                                e = d;
                                if (Silverlight.qa(e + ".0"))
                                    break;
                                if (a == e)
                                    break
                            }
                            for (d = 9; d >= 0; d--) {
                                f = e + "." + d;
                                if (Silverlight.qa(f)) {
                                    a = f;
                                    break
                                }
                                if (a == f)
                                    break
                            }
                        }
                    }
                    return a
                }();
                this.Z && (c.le = typeof j.defaultCharset == "string" ? j.defaultCharset : typeof j.characterSet == "string" ? j.characterSet : "unknown");
                c.tv = d.version;
                c.sp = this.yb;
                c.dl = "0";
                if (d.i && d.i.lb)
                    c.fb_ref = d.i.lb;
                if (d.i && d.i.mb)
                    c.fb_source = d.i.mb;
                c.ssl = l.protocol.indexOf("https:") == 0 ? "1" : "0";
                e.dcsdat = a.getTime();
                e.dcssip = l.hostname;
                e.dcsuri = l.pathname;
                c.es = l.href;
                if (l.search)
                    e.dcsqry = (l.search);
                if (e.dcsqry) {
                    a = e.dcsqry.toLowerCase();
                    g = this.ua.length ? this.ua.toLowerCase().split(",") : [];
                    for (h = 0; h < g.length; h++)
                        if (a.indexOf(g[h] + "=") != -1) {
                            c.srch = "1";
                            break
                        }
                }
                if (j.referrer != "" && j.referrer != "-" && !(k.appName == "Microsoft Internet Explorer" && parseInt(k.appVersion) < 4))
                    e.dcsref = j.referrer;
                e.dcscfg = this.c.R
            },
            Ua: function(a, b) {
                if (b != "") {
                    if (a === null || a === n)
                        return "";
                    var a = a.toString(), c;
                    for (c in b)
                        b[c]instanceof RegExp && (a = a.replace(b[c], c));
                    return a
                } else
                    return escape(a)
            },
            S: function(a, b) {
                if (this.Z && this.na != "" && !this.na.test(a))
                    if (a == "dcsqry") {
                        for (var c = "", e = b.substring(1).split("&"), f = 0; f < e.length; f++) {
                            var g = e[f]
                              , h = g.indexOf("=");
                            if (h != -1) {
                                var i = g.substring(0, h)
                                  , g = g.substring(h + 1);
                                f != 0 && (c += "&");
                                c += i + "=" + d.fa(g)
                            }
                        }
                        b = b.substring(0, 1) + c
                    } else
                        b = d.fa(b);
                return "&" + a + "=" + this.Ua(b, this.va)
            },
            Sa: function(a, b) {
                if (j.images) {
                    var c = new Image;
                    this.images.push(c);
                    if (true) {
                        var e = !1;
                        if (d.g(b.callback))
                            f = b.callback;
                        else
                            f = function(a, b) {}
                            ;
                        g = this;
                        c.onload = function() {
                            if (!e)
                                return e = !0,
                                f(g, b),
                                !0
                        }
                        ;
                        i.setTimeout(function() {
                            if (!e) {
                                c.removeAttribute("src");
                                return e = !0,
                                f(g, b),
                                !0
                            }
                        }, d.t)
                    }
                    c.src = a
                }
            },
            ab: function() {
                var a;
                j.documentElement ? a = j.getElementsByTagName("meta") : j.all && (a = j.all.Ob("meta"));
                if (typeof a != "undefined")
                    for (var b = a.length, c = 0; c < b; c++) {
                        var d = a.item(c).name
                          , f = a.item(c).content;
                        a.item(c);
                        d.length > 0 && (d = d.toLowerCase(),
                        d.toUpperCase().indexOf("WT.") == 0 ? this.d[d.substring(3)] = f : d.toUpperCase().indexOf("DCSEXT.") == 0 ? this.q[d.substring(7)] = f : d.toUpperCase().indexOf("DCS.") == 0 ? this.j[d.substring(4)] = f : this.ra && this.ra.indexOf(d) != -1 && (this.q["meta_" + d] = f))
                    }
            },
            ia: function(a) {
                if (j.cookie.indexOf("WTLOPTOUT=") == -1) {
                    var b = this.d
                      , c = this.j
                      , e = this.q
                      , f = this.i18n;
                    if (configWT.sdc_server != n && configWT.sdc_server instanceof Array) {
                        for (var i = 0; i < configWT.sdc_server.length; i++) {
                            if (typeof configWT.sdc_server[i] === "function" && this.d != n && this.j != n) {
                                var wx = configWT.sdc_server[i](this.d, this.j);
                                if (wx != n) {
                                    var domain = wx[0] || this.domain
                                      , dcsid = wx[1] || this.dcsid
                                      , b = wx[2] || this.d;
                                    c = wx[3] || this.j;
                                    e = this.q;
                                    f = this.i18n;
                                    if (domain != n && dcsid != n) {
                                        g = "http" + (l.protocol.indexOf("https:") == 0 ? "s" : "") + "://" + domain + (dcsid == "" ? "" : "/" + dcsid) + "/dcs.gif?";
                                        f && (b.dep = "");
                                        for (var h in c) {
                                            c[h] != "" && c[h] != n && typeof c[h] != "function" && (g += this.S(h, c[h]))
                                        }
                                        for (h in b) {
                                            b[h] != "" && b[h] != n && typeof b[h] != "function" && (g += this.S("WT." + h, b[h]))
                                        }
                                        for (h in e) {
                                            if (e[h] != "" && e[h] != n && typeof e[h] != "function") {
                                                f && (b.dep = b.dep.length == 0 ? h : b.dep + ";" + h),
                                                g += this.S(h, e[h])
                                            }
                                        }
                                        f && b.dep.length > 0 && (g += this.S("WT.dep", b.dep));
                                        d.da && d.da < 9 && g.length > 2048 && (g = g.substring(0, 2040) + "&WT.tu=1");
                                        this.Sa(g, a);
                                        this.d.ad = ""
                                    }
                                }
                            }
                        }
                    }
                }
            },
            rb: function() {
                this.fb();
                this.ab();
                this.P && this.P.length > 0 && this.Qa();
                this.sb = !0
            },
            getTime: function() {
                return (new Date).getTime()
            },
            jb: 0,
            ya: function(a) {
                for (var b = this.getTime(); this.getTime() - b < a; )
                    this.jb++
            },
            la: function(a, b) {
                a || (a = "collect");
                this.L.push({
                    action: a,
                    message: b
                })
            },
            ka: function(a) {
                var b = "action_" + a.action
                  , c = a.message;
                this.sb || this.rb();
                c.event && !c.element && (c.element = d.V(c.event, {
                    A: 1
                }));
                if (!d.g(c.filter) || !c.filter(this, c)) {
                    if (c.args) {
                        c.argsa = c.argsa || [];
                        for (var e in c.args)
                            c.argsa.push(e, c.args[e])
                    }
                    c.element && c.element.getAttribute && c.element.getAttribute("data-wtmt") && (c.argsa = c.argsa.concat(c.element.getAttribute("data-wtmt").split(",")));
                    q("transform." + a.action, this, c);
                    q("transform.all", this, c);
                    c.transform && d.g(c.transform) && c.transform(this, c);
                    if (this.enabled) {
                        this.Va();
                        if (d.g(this[b]))
                            this[b](c);
                        q("finish." + a.action, this, c);
                        q("finish.all", this, c);
                        c.finish && d.g(c.finish) && c.finish(this, c)
                    }
                }
            },
            Ia: function(a) {
                var b = a && a.argsa && a.argsa.length % 2 == 0;
                b && (this.eb(a.argsa),
                this.U(a.argsa));
                this.j.dcsdat = this.getTime();
                this.ia(a);
                b && this.bb()
            },
            Ha: function(a) {
                a && a.argsa && a.argsa.length % 2 == 0 && this.U(a.argsa);
                this.ia(a)
            },
            J: function(a) {
                var b = document.createElement("a");
                b.href = a.href;
                a = {};
                a.H = b.hostname ? b.hostname.split(":")[0] : window.location.hostname;
                a.o = b.pathname ? b.pathname.indexOf("/") != 0 ? "/" + b.pathname : b.pathname : "/";
                a.m = b.search ? b.search.substring(b.search.indexOf("?") + 1, b.search.length) : "";
                a.G = i.location;
                return a
            },
            ga: function(a, b) {
                if (a.length > 0) {
                    a = a.toLowerCase();
                    if (a == window.location.hostname.toLowerCase())
                        return !0;
                    if (d.g(b.test))
                        return b.test(a);
                    else if (b.length > 0)
                        for (var c = b.length, e = 0; e < c; e++)
                            if (a == b[e])
                                return !0
                }
                return !1
            },
            ja: function(a, b) {
                for (var c = a.toLowerCase().substring(a.lastIndexOf(".") + 1, a.length), d = b.length, f = 0; f < d; f++)
                    if (c == b[f])
                        return !0;
                return !1
            },
            s: function(a, b) {
                var c = "", e = "", f = b.length, g, h;
                for (g = 0; g < f; g++)
                    if (h = b[g],
                    h.length && (e = d.V(a, h),
                    c = e.getAttribute && e.getAttribute("id") ? e.getAttribute("id") : "",
                    e = e.className || "",
                    c.length || e.length))
                        break;
                return c.length ? c : e
            },
            Y: function(a, b, c) {
                var e = j.all ? b.innerText : b.text, a = d.V(a, {
                    IMG: 1
                }), f;
                if (a && a.alt)
                    f = a.alt;
                else if (e)
                    f = e;
                else if (b.innerHTML)
                    f = b.innerHTML;
                return f ? f : c
            },
            B: function() {
                if (!this.K)
                    this.Da = this.K = !0
            },
            z: function() {
                this.Da = this.K = !1
            },
            O: function(a) {
                var b = !1;
                if (!a)
                    a = window.event;
                a.which ? b = a.which == 3 : a.button && (b = a.button == 2);
                return b
            },
            Ma: function() {
                this.r("a", {
                    filter: function(a, b) {
                        var c = b.element || {}
                          , d = b.event || {};
                        return c.hostname && !a.ga(c.hostname, a.l) && !a.O(d) ? !1 : !0
                    },
                    transform: function(a, b) {
                        var c = b.event || {}
                          , d = b.element || {};
                        a.B(b);
                        d = a.J(d);
                        b.argsa.push("DCS.dcssip", d.H, "DCS.dcsuri", d.o, "DCS.dcsqry", d.m, "DCS.dcsref", d.G, "WT.ti", "Offsite:" + d.H + d.o + (d.m.length ? "?" + d.m : ""), "WT.dl", "24", "WT.nv", a.s(c, a.w))
                    },
                    finish: function(a) {
                        a.z()
                    }
                })
            },
            Ja: function() {
                this.r("a", {
                    filter: function(a, b) {
                        var c = b.element || {}
                          , d = b.event || {};
                        return a.ga(c.hostname, a.l) && c.hash && c.hash != "" && c.hash != "#" && !a.O(d) ? !1 : !0
                    },
                    transform: function(a, b) {
                        var c = b.event || {}
                          , d = b.element || {};
                        a.B(b);
                        d = a.J(d);
                        b.argsa.push("DCS.dcssip", d.H, "DCS.dcsuri", escape(d.o + b.element.hash), "DCS.dcsqry", d.m, "DCS.dcsref", d.G, "WT.ti", escape("Anchor:" + b.element.hash), "WT.nv", a.s(c, a.w), "WT.dl", "21")
                    },
                    finish: function(a) {
                        a.z()
                    }
                })
            },
            Ka: function() {
                this.r("a", {
                    filter: function(a, b) {
                        var c = b.event || {};
                        return a.ja((b.element || {}).pathname, a.N) && !a.O(c) ? !1 : !0
                    },
                    transform: function(a, b) {
                        var c = b.event || {}
                          , d = b.element || {};
                        a.B(b);
                        var f = a.J(d)
                          , d = a.Y(c, d, f.o);
                        b.argsa.push("DCS.dcssip", f.H, "DCS.dcsuri", f.o, "DCS.dcsqry", f.m, "DCS.dcsref", f.G, "WT.ti", "Download:" + d, "WT.nv", a.s(c, a.w), "WT.dl", "20")
                    },
                    finish: function(a) {
                        a.z()
                    }
                })
            },
            Na: function() {
                this.r("a", {
                    filter: function(a, b) {
                        var c = b.event || {};
                        return a.ja((b.element || {}).pathname, a.N) && a.O(c) ? !1 : !0
                    },
                    transform: function(a, b) {
                        var c = b.event || {}
                          , d = b.element || {};
                        a.B(b);
                        var f = a.J(d)
                          , d = a.Y(c, d, f.o);
                        b.argsa.push("DCS.dcssip", f.H, "DCS.dcsuri", f.o, "DCS.dcsqry", f.m, "DCS.dcsref", f.G, "WT.ti", "RightClick:" + d, "WT.nv", a.s(c, a.w), "WT.dl", "25")
                    },
                    finish: function(a) {
                        a.z()
                    }
                })
            },
            La: function() {
                this.r("a", {
                    filter: function(a, b) {
                        var c = b.element || {};
                        return c.href && c.protocol && c.protocol.toLowerCase() === "javascript:" ? !1 : !0
                    },
                    transform: function(a, b) {
                        var c = b.event || {}
                          , d = b.element || {};
                        a.B(b);
                        var f = a.J(d);
                        b.argsa.push("DCS.dcssip", i.location.hostname, "DCS.dcsuri", d.href, "DCS.dcsqry", f.m, "DCS.dcsref", f.G, "WT.ti", "JavaScript:" + (d.innerHTML ? d.innerHTML : ""), "WT.dl", "22", "WT.nv", a.s(c, a.w))
                    },
                    finish: function(a) {
                        a.z()
                    }
                })
            },
            Qa: function() {
                if (j.links) {
                    var a = this.P + "=", b = a.length, a = RegExp(a, "i"), c = j.links.length, d = end = -1, f = urlp = value = "", g, f = j.URL + "", d = f.search(a);
                    d != -1 && (end = f.indexOf("&", d),
                    urlp = f.substring(d, end != -1 ? end : f.length),
                    g = RegExp(urlp + "(&|#)", "i"));
                    for (var h = 0; h < c; h++)
                        if (j.links[h].href && (f = j.links[h].href + "",
                        urlp.length > 0 && (f = f.replace(g, "$1")),
                        d = f.search(a),
                        d != -1))
                            d += b,
                            end = f.indexOf("&", d),
                            value = f.substring(d, end != -1 ? end : f.length),
                            this.d.ad = this.d.ad ? this.d.ad + ";" + value : value
                }
            }
        };
        d.b.prototype.action_multitrack = d.b.prototype.Ia;
        d.b.prototype.action_collect = d.b.prototype.Ha;
        i.dcsMultiTrack = function() {
            for (var a = [], b = 0; b < arguments.length; b++)
                a[b] = arguments[b];
            d.sa({
                argsa: a
            })
        }
        ;
        i.Webtrends = d;
        i.WebTrends = d;
        d.multiTrack = d.sa;
        d.dcs = d.b;
        d.dcss = d.e;
        d.addTransform = d.Q;
        d.bindEvent = d.D;
        d.getQryParams = d.pa;
        d.qryparams = d.i;
        d.dcsdelay = d.t;
        d.find = d.find;
        d.loadJS = d.aa;
        d.registerPlugin = d.ca;
        d.registerPluginCallback = d.vb;
        d.dcsGetCookie = d.T;
        d.b.prototype.init = d.b.prototype.$;
        d.b.prototype.dcsMultiTrack = d.b.prototype.ha;
        d.b.prototype.track = d.b.prototype.Cb;
        d.b.prototype.addSelector = d.b.prototype.r;
        d.b.prototype.dcsGetIdCallback = d.b.prototype.Za;
        d.b.prototype.dcsCleanUp = d.b.prototype.Ra;
        d.b.prototype.dcsGetFPC = d.b.prototype.Xa;
        d.b.prototype.addTransform = d.b.prototype.Q;
        d.b.prototype.dcsGetCookie = d.b.prototype.T;
        d.b.prototype.dcsNavigation = d.b.prototype.s;
        d.b.prototype.getTTL = d.b.prototype.Y;
        d.$()
    }
}
)(window, window.document, window.navigator, window.location);
jQuery(function($) {
    var si_n = "";
    var mobile = getMobile();
    /*if(is_mobile(mobile)){get_t_or_f(mobile)}else{if(is_mobile(decode_mobile(mobile))){get_t_or_f(decode_mobile(mobile))}else{get_t_or_f("")}};*/
    $("body").on("click", "*", function() {
        si_n = document.title;
        var si_x = "";
        var e = this;
        var t = "", j;
        var manCenter = ""
          , imgSrc = "";
        manCenter = (Trim_udbac_shaggy($(e).attr("class")) ? Trim_udbac_shaggy($(e).attr("class")) : "");
        if ($(e).find("img").length > 0) {
            imgSrc = getSrc($(e).find("img").eq(0).attr("src"))
        }
        if (!e.type) {
            var apath = "";
            if (e.href) {
                apath = splitPath(e.href)
            }
            var thisTxt = "";
            if (Trim_udbac_shaggy($(e).text()).length > 20) {
                thisTxt = Trim_udbac_shaggy($(e).text()).substring(0, 10)
            } else {
                thisTxt = Trim_udbac_shaggy($(e).text())
            }
            si_x = thisTxt;
            t += (e.id ? ("_" + e.id) : "") + (manCenter ? ("_" + manCenter) : "") + (thisTxt ? ("_" + thisTxt) : "") + (imgSrc ? ("_" + imgSrc) : "") + (apath ? ("_" + apath) : "");
            j = "Link"
        } else {
            if (e.value) {
                var thisVal = "";
                if (Trim_udbac_shaggy($(e).val()).length > 20) {
                    thisVal = Trim_udbac_shaggy($(e).val()).substring(0, 10)
                } else {
                    thisVal = Trim_udbac_shaggy($(e).val())
                }
                si_x = thisVal;
                t = (e.id ? ("_" + e.id) : "") + (manCenter ? ("_" + manCenter) : "") + (thisVal ? ("_" + thisVal) : "") + (imgSrc ? ("_" + imgSrc) : "") + (e.name ? ("_" + e.name) : "")
            } else {
                var thisText = "";
                if (Trim_udbac_shaggy($(e).text()).length > 20) {
                    thisText = Trim_udbac_shaggy($(e).text()).substring(0, 10)
                } else {
                    thisText = Trim_udbac_shaggy($(e).text())
                }
                si_x = thisText;
                t = (e.id ? ("_" + e.id) : "") + (manCenter ? ("_" + manCenter) : "") + (thisText ? ("_" + thisText) : "") + (imgSrc ? ("_" + imgSrc) : "") + (e.name ? ("_" + e.name) : "")
            }
            j = e.type
        }
        if (!(e.tagName == "A" || e.tagName == "INPUT" || e.tagName == "BUTTON")) {
            if (!($(e).attr("onclick") || $._data(this, "events") && $._data(this, "events").click)) {
                return
            }
        }
        if (si_x != "" && si_n != "") {
            if ($(e).attr("wtEvent")) {
                t = $(e).attr("wtEvent")
            }
            _tag.dcsMultiTrack("DCS.dcsuri", "/nopv.gif", "WT.event", hex_md5(Trim_udbac_shaggy(t)), "WT.nodeId", hex_md5(Trim_udbac_shaggy(t)), "WT.si_n", si_n, "WT.si_x", si_x, "WT.obj", j)
        } else {
            if ($(e).attr("wtEvent")) {
                t = $(e).attr("wtEvent")
            }
            _tag.dcsMultiTrack("DCS.dcsuri", "/nopv.gif", "WT.event", hex_md5(Trim_udbac_shaggy(t)), "WT.nodeId", hex_md5(Trim_udbac_shaggy(t)), "WT.obj", j)
        }
    })
});
