import{P as v,R as S,S as C,Y as s}from"./chunk-LW25QY7T.js";import{F as b}from"./chunk-W7UFZCRW.js";import{V as d,Y as c,_ as o,dc as h,eb as p,ec as g,ib as m,id as k,jb as u,pc as y,qb as f,ta as l}from"./chunk-LKYCDCNC.js";import{a as r,b as a}from"./chunk-XTKXLKF5.js";var I=`
    .p-skeleton {
        display: block;
        overflow: hidden;
        background: dt('skeleton.background');
        border-radius: dt('skeleton.border.radius');
    }

    .p-skeleton::after {
        content: '';
        animation: p-skeleton-animation 1.2s infinite;
        height: 100%;
        left: 0;
        position: absolute;
        right: 0;
        top: 0;
        transform: translateX(-100%);
        z-index: 1;
        background: linear-gradient(90deg, rgba(255, 255, 255, 0), dt('skeleton.animation.background'), rgba(255, 255, 255, 0));
    }

    [dir='rtl'] .p-skeleton::after {
        animation-name: p-skeleton-animation-rtl;
    }

    .p-skeleton-circle {
        border-radius: 50%;
    }

    .p-skeleton-animation-none::after {
        animation: none;
    }

    @keyframes p-skeleton-animation {
        from {
            transform: translateX(-100%);
        }
        to {
            transform: translateX(100%);
        }
    }

    @keyframes p-skeleton-animation-rtl {
        from {
            transform: translateX(100%);
        }
        to {
            transform: translateX(-100%);
        }
    }
`;var D={root:{position:"relative"}},N={root:({instance:e})=>["p-skeleton p-component",{"p-skeleton-circle":e.shape==="circle","p-skeleton-animation-none":e.animation==="none"}]},M=(()=>{class e extends v{name="skeleton";style=I;classes=N;inlineStyles=D;static \u0275fac=(()=>{let t;return function(n){return(t||(t=l(e)))(n||e)}})();static \u0275prov=d({token:e,factory:e.\u0275fac})}return e})();var w=new c("SKELETON_INSTANCE"),q=(()=>{class e extends C{componentName="Skeleton";$pcSkeleton=o(w,{optional:!0,skipSelf:!0})??void 0;bindDirectiveInstance=o(s,{self:!0});onAfterViewChecked(){this.bindDirectiveInstance.setAttrs(this.ptms(["host","root"]))}styleClass;shape="rectangle";animation="wave";borderRadius;size;width="100%";height="1rem";_componentStyle=o(M);get containerStyle(){let t=this._componentStyle?.inlineStyles.root,i;return this.$unstyled()||(this.size?i=a(r({},t),{width:this.size,height:this.size,borderRadius:this.borderRadius}):i=a(r({},t),{width:this.width,height:this.height,borderRadius:this.borderRadius})),i}get dataP(){return this.cn({[this.shape]:this.shape})}static \u0275fac=(()=>{let t;return function(n){return(t||(t=l(e)))(n||e)}})();static \u0275cmp=p({type:e,selectors:[["p-skeleton"]],hostVars:6,hostBindings:function(i,n){i&2&&(f("aria-hidden",!0)("data-p",n.dataP),h(n.containerStyle),g(n.cn(n.cx("root"),n.styleClass)))},inputs:{styleClass:"styleClass",shape:"shape",animation:"animation",borderRadius:"borderRadius",size:"size",width:"width",height:"height"},features:[y([M,{provide:w,useExisting:e},{provide:S,useExisting:e}]),m([s]),u],decls:0,vars:0,template:function(i,n){},dependencies:[k,b],encapsulation:2,changeDetection:0})}return e})();export{q as a};
/**i18n:4b716d77d93dcb87661a2e5387c37fdde63163c97979a250c9cd1309daa5e294*/
