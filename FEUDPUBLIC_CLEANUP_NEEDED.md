# FeudPublic.jsx Manual Cleanup Required

## Issue:
There's duplicate item listing code in FeudPublic.jsx that needs to be removed.

## Instructions:

1. Open `src/pages/FeudPublic.jsx` in your editor

2. Find lines 642-924 (approximately) - This is the OLD item listing section that needs to be DELETED

3. Delete everything from line 642:
   ```
              <div className="flex flex-col gap-8">
   ```
   
   Through line 924:
   ```
            </section>
   
            <div className="flex items-center gap-3 text-gray-500 uppercase text-xs tracking-[0.28em] px-1">
              <span className="text-gray-500">Game</span>
              <div className="flex-1 border-t border-gray-200" />
            </div>
   ```

4. After deletion, the structure should look like:
   ```javascript
   {!loading && feud && (
     <>
       {selectedTemplate === 'showcase' && <ShowcaseTemplate {...templateProps} />}
       {selectedTemplate === 'minimal' && <MinimalTemplate {...templateProps} />}
       {selectedTemplate === 'premium' && <PremiumTemplate {...templateProps} />}
       {(selectedTemplate === 'classic' || !selectedTemplate) && <ClassicTemplate {...templateProps} />}

       <div className="flex items-center gap-3 text-gray-500 uppercase text-xs tracking-[0.28em] px-1 mt-10">
         <span className="text-gray-500">Game</span>
         <div className="flex-1 border-t border-gray-200" />
       </div>

       {/* Game */}
       <section className="p-6">
         ... game content continues ...
   ```

5. Save the file

## What to Delete:
- All the duplicate media gallery code
- All the duplicate item specifics code
- All the duplicate "Ask the seller" chat form code
- The duplicate Game section divider

This is duplicate code because the templates now handle all of this rendering.
