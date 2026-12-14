import { useState, useEffect } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue} from "@/components/ui/select"
import projectService from "@/services/project.service";
import toolService from "@/services/tool.service";
import formService from "@/services/form.service";
import profileService from "@/services/profile.service";
import { toast } from "sonner";
import { 
    PlusIcon, 
    Loader2, 
    WrenchIcon, 
    InfoIcon
} from "lucide-react";
import { DatePickerField } from "@/components/DynamicForm/DynamicField";
import { ValidationPeriodPicker } from "@/components/tools/ValidationPeriodPicker";

interface ToolFormModalProps {
    storeId: string;
    onSuccess: () => void;
    tool?: any;
    triggerButton?: React.ReactElement;
}

function HorizontalField({
    label,
    required,
    children,
    labelWidth = "w-36 sm:w-44",
    hint
}: {
    label: React.ReactNode;
    required?: boolean;
    children: React.ReactNode;
    labelWidth?: string;
    hint?: string;
}) {
    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4 w-full">
            <Label className={`${labelWidth} shrink-0 text-xs sm:text-sm font-medium text-foreground flex items-center justify-between`}>
                <span className="flex flex-col">
                    <span className="flex items-center gap-1">
                        <span>{label}</span>
                        {required && <span className="text-destructive font-bold">*</span>}
                    </span>
                    {hint && <span className="text-[10px] text-muted-foreground font-normal">{hint}</span>}
                </span>
            </Label>
            <div className="flex-1 min-w-0 w-full">
                {children}
            </div>
        </div>
    );
}

export function ToolFormModal({ storeId, onSuccess, tool, triggerButton }: ToolFormModalProps) {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [projects, setProjects] = useState<any[]>([]);
    const [suppliers, setSuppliers] = useState<any[]>([]);
    const [selectedSupplierName, setSelectedSupplierName] = useState<string>("");
    const [formSchema, setFormSchema] = useState<any>(null);
    const [dateValues, setDateValues] = useState<Record<string, string>>({});
    const [validationValue, setValidationValue] = useState<string>("");

    useEffect(() => {
        if (open) {
            fetchProjects();
            fetchFormSchema();
            fetchSuppliers();
        }
    }, [open]);

    useEffect(() => {
        if (tool) {
            const initialPurchaser = tool.purchaserName || tool.customFields?.purchaserName || "";
            if (initialPurchaser) {
                setSelectedSupplierName(initialPurchaser);
            }
            const dates: Record<string, string> = {};
            if (tool.dateOfSupply) dates.dateOfSupply = tool.dateOfSupply;
            if (tool.customFields) {
                Object.entries(tool.customFields).forEach(([k, v]) => {
                    if (typeof v === 'string') dates[k] = v;
                });
            }
            setDateValues(dates);
            const initVal = tool.validityPeriod || tool.validation || tool.customFields?.validation || tool.customFields?.validityPeriod || "";
            setValidationValue(initVal);
        } else {
            setDateValues({});
            setValidationValue("");
        }
    }, [tool, open]);

    const fetchProjects = async () => {
        try {
            const data = await projectService.getProjects();
            if (data.success) {
                setProjects(data.data);
            }
        } catch (error) {
            console.error(error);
        }
    };

    const fetchSuppliers = async () => {
        try {
            const res = await profileService.getProfiles({ profileType: 'Supplier', limit: 1000 });
            if (res.success && res.data) {
                setSuppliers(res.data);
            }
        } catch (error) {
            console.error("Failed to fetch suppliers:", error);
        }
    };

    const fetchFormSchema = async () => {
        try {
            const res = await formService.getFormBySlug('tool-form');
            if (res.success && res.data) {
                setFormSchema(res.data);
            }
        } catch (error) {
            console.error("Failed to fetch tool-form schema", error);
        }
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoading(true);

        const formData = new FormData(e.currentTarget);
        const data = Object.fromEntries(formData.entries());
        data.currentSite = storeId; 

        if (selectedSupplierName && !data.purchaserName) {
            data.purchaserName = selectedSupplierName;
        }

        const matchedSup = suppliers.find(s => s.name === (data.purchaserName || selectedSupplierName));
        if (matchedSup) {
            if (!data.supplierCode && matchedSup.code) {
                data.supplierCode = matchedSup.code;
            }
            if (!data.purchaserContact && (matchedSup.contactPhone || matchedSup.contactPerson)) {
                data.purchaserContact = matchedSup.contactPhone || matchedSup.contactPerson;
            }
        }

        try {
            const isEdit = Boolean(tool && (tool._id || tool.toolId));
            const toolIdToUpdate = isEdit ? (tool._id || tool.toolId) : null;
            
            const result = isEdit
                ? await toolService.updateTool(toolIdToUpdate, data)
                : await toolService.createTool(storeId, data);

            if (result.success) {
                toast.success(isEdit ? "Tool updated successfully" : "Tool created successfully");
                setOpen(false);
                onSuccess();
            } else {
                toast.error(result.message || (isEdit ? "Failed to update tool" : "Failed to create tool"));
            }
        } catch (error: any) {
            console.error(error);
            const message = error?.response?.data?.message || "An error occurred";
            toast.error(message);
        } finally {
            setLoading(false);
        }
    };

    const renderField = (field: any) => {
        const isRequired = field.validations?.some((v: any) => v.type === 'required');
        
        // Use customFields fallback if it's a dynamic field not in root tool object
        let defaultValue = tool?.[field.name];
        if (defaultValue === undefined && tool?.customFields) {
            defaultValue = tool.customFields[field.name];
        }
        
        const fieldNameLower = String(field.name || '').toLowerCase();
        const labelLower = String(field.label || '').trim().toLowerCase();

        if (fieldNameLower === 'currentsite' || fieldNameLower === 'current_site' || labelLower === 'current_site') {
            const siteDisplay =
                defaultValue && typeof defaultValue === 'object'
                    ? (defaultValue.name || defaultValue.storeCode || defaultValue._id || 'Assigned Store')
                    : (defaultValue || 'Assigned Store');
            return (
                <HorizontalField key={field.id} label={field.label} hint={field.helperText}>
                    <Input
                        id={field.name}
                        value={siteDisplay}
                        readOnly
                        disabled
                        className="h-9 rounded-xl bg-muted/50 border-border/70 text-muted-foreground"
                    />
                </HorizontalField>
            );
        }

        if (
            fieldNameLower === 'toolid' ||
            fieldNameLower === 'tool_id' ||
            fieldNameLower === 'qrlink' ||
            fieldNameLower === 'qr_link' ||
            labelLower === 'tool id creation' ||
            labelLower === 'qr link'
        ) {
            return (
                <HorizontalField key={field.id} label={field.label} hint={field.helperText}>
                    <Input
                        id={field.name}
                        value={defaultValue || 'Auto-generated on save'}
                        readOnly
                        disabled
                        className="h-9 rounded-xl bg-muted/50 border-border/70 text-muted-foreground font-mono"
                    />
                </HorizontalField>
            );
        }

        if (field.name === 'project') {
             // Special case for Project dropdown
             return (
                 <HorizontalField key={field.id} label={field.label} required={isRequired} hint={field.helperText}>
                    <div className="relative">
                        <Select name={field.name} defaultValue={defaultValue?._id || defaultValue || ""}>
                            <SelectTrigger className="flex h-9 w-full rounded-xl border border-input bg-background px-3 py-1.5 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors cursor-pointer font-medium">
                                <SelectValue placeholder="Select Project Site...">
                                    {(val: any) => {
                                        if (!val) return null;
                                        const proj = projects.find(p => p._id === val);
                                        return proj ? proj.name : val;
                                    }}
                                </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                                {projects.map((p) => (
                                    <SelectItem key={p._id} value={p._id}>
                                        {p.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                 </HorizontalField>
             );
        }

        const isSupplierField =
            field.name === 'purchaserName' ||
            field.name === 'purchaser_name' ||
            field.name === 'supplierName' ||
            field.name === 'supplier' ||
            labelLower === 'purchaser_name' ||
            labelLower === 'supplier name' ||
            labelLower === 'purchased by';

        if (isSupplierField) {
            const currentVal = selectedSupplierName || defaultValue || "";

            return (
                <HorizontalField key={field.id} label={field.label || "Supplier Name"} required={isRequired} hint={field.helperText || "Select from created suppliers"}>
                    <div className="relative">
                        <Select 
                            name={field.name} 
                            value={currentVal} 
                            onValueChange={(val) => {
                                setSelectedSupplierName(val);
                                const matchedSup = suppliers.find(s => s.name === val);
                                if (matchedSup) {
                                    const supplierCodeInput = document.querySelector('input[name="supplierCode"], input[name="supplier_code"]') as HTMLInputElement;
                                    if (supplierCodeInput && matchedSup.code) {
                                        supplierCodeInput.value = matchedSup.code;
                                    }
                                    const purchaserContactInput = document.querySelector('input[name="purchaserContact"], input[name="purchaser_contact"]') as HTMLInputElement;
                                    if (purchaserContactInput && (matchedSup.contactPhone || matchedSup.contactPerson)) {
                                        purchaserContactInput.value = matchedSup.contactPhone || matchedSup.contactPerson;
                                    }
                                }
                            }}
                        >
                            <SelectTrigger className="flex h-9 w-full rounded-xl border border-input bg-background px-3 py-1.5 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors cursor-pointer font-medium">
                                <SelectValue placeholder="Select Supplier Name...">
                                    {(val: any) => {
                                        if (!val) return null;
                                        const sup = suppliers.find(s => s.name === val);
                                        return sup ? `${sup.name} (${sup.code})` : val;
                                    }}
                                </SelectValue>
                            </SelectTrigger>
                            <SelectContent className="max-h-60 overflow-y-auto">
                                {suppliers.length === 0 ? (
                                    <div className="p-3 text-xs text-muted-foreground text-center">
                                        No suppliers created yet. Go to Suppliers (Purchaser Name) to create one.
                                    </div>
                                ) : (
                                    suppliers.map((sup) => (
                                        <SelectItem key={sup._id} value={sup.name}>
                                            <div className="flex items-center justify-between gap-2 w-full">
                                                <span className="font-semibold">{sup.name}</span>
                                                <span className="text-xs font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                                                    {sup.code}
                                                </span>
                                            </div>
                                        </SelectItem>
                                    ))
                                )}
                                {defaultValue && !suppliers.some(s => s.name === defaultValue) && (
                                    <SelectItem key="legacy-supplier" value={defaultValue}>
                                        {defaultValue}
                                    </SelectItem>
                                )}
                            </SelectContent>
                        </Select>
                    </div>
                </HorizontalField>
            );
        }
        
        if (field.type === 'select') {
            return (
                 <HorizontalField key={field.id} label={field.label} required={isRequired} hint={field.helperText}>
                    <div className="relative">
                        <Select name={field.name} defaultValue={defaultValue || ""}>
                            <SelectTrigger className="flex h-9 w-full rounded-xl border border-input bg-background px-3 py-1.5 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors cursor-pointer font-medium">
                                <SelectValue placeholder={`Select ${field.label}...`}>
                                    {(val: any) => {
                                        if (!val) return null;
                                        const opt = field.options?.find((o: any) => o.value === val);
                                        return opt ? opt.label : val;
                                    }}
                                </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                                {field.options?.map((opt: any) => (
                                    <SelectItem key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                 </HorizontalField>
             );
        }
        
        const fieldTypeLower = String(field.type || '').toLowerCase();
        const isDateField = fieldTypeLower === 'date' || fieldTypeLower === 'calendar' || fieldTypeLower === 'calender';

        if (isDateField) {
            const currentVal = dateValues[field.name] !== undefined ? dateValues[field.name] : (defaultValue || "");
            return (
                <HorizontalField key={field.id} label={field.label} required={isRequired} hint={field.helperText}>
                    <DatePickerField
                        id={`picker_${field.name}`}
                        value={currentVal}
                        onChange={(newDate) => {
                            setDateValues(prev => ({ ...prev, [field.name]: newDate }));
                        }}
                        placeholder={field.placeholder || "Select date"}
                    />
                    <input type="hidden" name={field.name} value={currentVal} />
                </HorizontalField>
            );
        }

        const isValidationField = field.name === 'validityPeriod' || field.name === 'validation' || (field.label && field.label.toLowerCase() === 'validation');
        if (isValidationField) {
            return (
                <HorizontalField key={field.id} label={field.label || "Validation Period"} required={isRequired} hint={field.helperText}>
                    <ValidationPeriodPicker
                        value={validationValue !== undefined && validationValue !== "" ? validationValue : (defaultValue || "")}
                        onChange={(val) => setValidationValue(val)}
                        clearLabel="Select Unit (Month / Year)"
                    />
                    <input type="hidden" name={field.name} value={validationValue} />
                </HorizontalField>
            );
        }

        return (
            <HorizontalField key={field.id} label={field.label} required={isRequired} hint={field.helperText}>
                <Input 
                    id={field.name} 
                    name={field.name} 
                    type={field.type === 'number' ? 'number' : 'text'}
                    defaultValue={defaultValue || ""} 
                    placeholder={field.placeholder || ""} 
                    required={isRequired} 
                    className="h-9 rounded-xl bg-background border-border/70"
                />
            </HorizontalField>
        );
    };

    const getFields = () => {
        if (!formSchema?.fields) return [];
        const fields = [...formSchema.fields].sort((a, b) => a.order - b.order);

        const hasSupplierField = fields.some((f) => {
            const l = (f.label || '').trim().toLowerCase();
            return (
                f.name === 'purchaserName' ||
                f.name === 'purchaser_name' ||
                f.name === 'supplierName' ||
                f.name === 'supplier' ||
                l === 'purchaser_name' ||
                l === 'supplier name' ||
                l === 'purchased by'
            );
        });

        if (!hasSupplierField) {
            fields.push({
                id: 'purchaserName',
                name: 'purchaserName',
                label: 'purchaser_name',
                type: 'select',
                helperText: 'Select supplier from registered profiles',
                order: fields.length
            });
        }

        return fields;
    };

    const allFields = getFields();

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger render={
                triggerButton ? triggerButton : (
                    <Button className="gap-1.5 rounded-lg shadow-xs cursor-pointer h-7.5 px-3 text-[11px] font-semibold" size="sm">
                        <PlusIcon className="size-3.5" />
                        Add Tool
                    </Button>
                )
            } />
            <SheetContent 
                className="w-[98vw] sm:max-w-none p-0 flex flex-col gap-0 border-l border-border/50 shadow-2xl overflow-hidden bg-background" 
                style={{ maxWidth: '1050px' }}
                side="right"
            >
                <SheetHeader className="px-6 py-4 border-b border-border/60 bg-muted/20 backdrop-blur-sm shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                            <WrenchIcon className="size-3.5" />
                            <span>Tool Inventory</span>
                        </div>
                        <SheetTitle className="text-xl font-bold tracking-tight text-foreground">
                            {tool ? "Edit Tool Information" : "Register New Tool"}
                        </SheetTitle>
                        <SheetDescription className="text-xs text-muted-foreground">
                            {tool 
                                ? "Update tool information below."
                                : "Fill out the details below to add this tool to store inventory."
                            }
                        </SheetDescription>
                    </div>
                </SheetHeader>

                <div className="flex-1 min-h-0 overflow-y-auto px-6 py-6">
                    {!formSchema ? (
                        <div className="flex justify-center items-center h-full">
                            <Loader2 className="size-6 animate-spin text-primary" />
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} id="add-tool-form" className="space-y-6">
                            <div className="bg-card border border-border/60 rounded-2xl p-5 shadow-xs space-y-4">
                                <div className="flex items-center justify-between border-b border-border/40 pb-2.5">
                                    <div className="flex items-center gap-2">
                                        <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                                            <WrenchIcon className="size-4" />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-sm sm:text-base text-foreground">
                                                Tool Details
                                            </h3>
                                            <p className="text-xs text-muted-foreground">Fill out the tool details based on the form configuration</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-3.5">
                                    {allFields.map(field => renderField(field))}
                                </div>
                            </div>
                        </form>
                    )}
                </div>

                <div className="p-5 border-t border-border/60 bg-muted/30 backdrop-blur-md flex flex-wrap items-center justify-between gap-4 shrink-0 mt-auto">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <InfoIcon className="size-4 text-primary shrink-0" />
                        <span>Fields with <strong className="text-destructive">*</strong> are required based on form schema.</span>
                    </div>

                    <div className="flex items-center gap-3">
                        <Button 
                            type="button" 
                            variant="outline" 
                            onClick={() => setOpen(false)}
                            className="h-10 px-5 rounded-xl font-medium cursor-pointer"
                        >
                            Cancel
                        </Button>
                        <Button 
                            type="submit" 
                            form="add-tool-form" 
                            disabled={loading || !formSchema} 
                            className="h-10 px-7 rounded-xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm cursor-pointer"
                        >
                            {loading ? <Loader2 className="size-4 animate-spin mr-2" /> : null}
                            {tool ? "Save Changes" : "Save Tool"}
                        </Button>
                    </div>
                </div>
            </SheetContent>
        </Sheet>
    );
}
