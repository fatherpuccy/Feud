import React, { useState, createContext, useContext } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "../../lib/utils";

const AccordionContext = createContext({});

export function Accordion({ children, type = "single", collapsible = false, className, defaultValue }) {
  const [value, setValue] = useState(defaultValue || (type === "single" ? "" : []));

  const handleValueChange = (itemValue) => {
    if (type === "single") {
      setValue(prev => (prev === itemValue && collapsible ? "" : itemValue));
    } else {
      setValue(prev => {
        if (Array.isArray(prev)) {
           if (prev.includes(itemValue)) return prev.filter(v => v !== itemValue);
           return [...prev, itemValue];
        }
        return [itemValue];
      });
    }
  };

  return (
    <AccordionContext.Provider value={{ value, onValueChange: handleValueChange, type }}>
      <div className={cn("space-y-0", className)}>
        {children}
      </div>
    </AccordionContext.Provider>
  );
}

export function AccordionItem({ children, value, className }) {
  const context = useContext(AccordionContext);
  const isOpen = context.type === "single" ? context.value === value : (Array.isArray(context.value) && context.value.includes(value));
  
  return (
    <div 
      className={cn("border-b border-neutral-200 dark:border-neutral-800 last:border-0", className)} 
      data-state={isOpen ? "open" : "closed"}
    >
      {React.Children.map(children, child => {
         if (React.isValidElement(child)) {
           return React.cloneElement(child, { itemValue: value });
         }
         return child;
      })}
    </div>
  );
}

export function AccordionTrigger({ children, className, itemValue }) {
  const context = useContext(AccordionContext);
  const isOpen = context.type === "single" ? context.value === itemValue : (Array.isArray(context.value) && context.value.includes(itemValue));

  return (
    <button
      type="button"
      onClick={() => context.onValueChange(itemValue)}
      className={cn("flex w-full items-center justify-between py-6 text-left font-medium transition-all data-[state=open]:text-neutral-900 dark:data-[state=open]:text-neutral-100", className)}
      data-state={isOpen ? "open" : "closed"}
    >
      {children}
    </button>
  );
}

export function AccordionContent({ children, className, itemValue }) {
  const context = useContext(AccordionContext);
  const isOpen = context.type === "single" ? context.value === itemValue : (Array.isArray(context.value) && context.value.includes(itemValue));

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="overflow-hidden"
        >
          <div className={cn("pb-6", className)}>
            {children}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
