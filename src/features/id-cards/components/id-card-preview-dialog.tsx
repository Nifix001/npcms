"use client";

import {
    useRef,
    useState,
} from "react";

import {
    Eye,
    Loader2,
    AlertCircle,
    RefreshCw,
} from "lucide-react";

import {
    Button,
} from "@/components/ui/button";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import {
    getIdCardRenderDataAction,
} from "../actions/id-card-render.actions";

import {
    IdCardPreview,
} from "./id-card-preview";

import type {
    IdCardRenderData,
} from "../types/id-card-render.types";

interface IdCardPreviewDialogProps {
    cardId: string;
}

export function IdCardPreviewDialog({
    cardId,
}: IdCardPreviewDialogProps) {
    return (
        <IdCardPreviewDialogContent
            key={cardId}
            cardId={cardId}
        />
    );
}

function IdCardPreviewDialogContent({
    cardId,
}: IdCardPreviewDialogProps) {
    const [open, setOpen] =
        useState(false);

    const [loading, setLoading] =
        useState(false);

    const [data, setData] =
        useState<IdCardRenderData | null>(
            null
        );

    const [error, setError] =
        useState<string | null>(null);

    const requestVersion = useRef(0);

    async function loadPreview() {
        const currentRequest =
            ++requestVersion.current;

        setLoading(true);
        setError(null);
        setData(null);

        try {
            const result =
                await getIdCardRenderDataAction({
                    cardId,
                });

            if (
                currentRequest !==
                requestVersion.current
            ) {
                return;
            }

            if (!result.success) {
                setError(result.error);
                return;
            }

            setData(result.data);
        } catch {
            if (
                currentRequest ===
                requestVersion.current
            ) {
                setError(
                    "The ID card preview could not be loaded."
                );
            }
        } finally {
            if (
                currentRequest ===
                requestVersion.current
            ) {
                setLoading(false);
            }
        }
    }

    function handleOpenChange(
        nextOpen: boolean
    ) {
        setOpen(nextOpen);

        if (nextOpen) {
            void loadPreview();
            return;
        }

        // Discard pending responses and
        // remove card data from component state.
        requestVersion.current += 1;

        setData(null);
        setError(null);
        setLoading(false);
    }

    return (
        <Dialog
            open={open}
            onOpenChange={handleOpenChange}
        >
            <Button
                variant="outline"
                size="sm"
                onClick={() => handleOpenChange(true)}
            >
                <Eye className="mr-2 h-4 w-4" />

                Preview ID Card
            </Button>

            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>
                        Participant ID card
                    </DialogTitle>

                    <DialogDescription>
                        Preview the front and back of
                        the official championship card.
                    </DialogDescription>
                </DialogHeader>

                {loading && (
                    <div className="flex flex-col items-center justify-center gap-3 py-16">
                        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />

                        <p className="text-sm text-muted-foreground">
                            Preparing secure card preview...
                        </p>
                    </div>
                )}

                {error && (
                    <div className="space-y-4 rounded-lg border p-5">
                        <div className="flex items-start gap-3 text-destructive">
                            <AlertCircle className="h-5 w-5 shrink-0" />

                            <p className="text-sm">
                                {error}
                            </p>
                        </div>

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                void loadPreview();
                            }}
                        >
                            <RefreshCw className="mr-2 h-4 w-4" />

                            Retry
                        </Button>
                    </div>
                )}

                {data && !loading && !error && (
                    <IdCardPreview data={data} />
                )}

                <DialogFooter>
                    {data && (
                        <Button
                            variant="outline"
                            onClick={() => {
                                void loadPreview();
                            }}
                        >
                            <RefreshCw className="mr-2 h-4 w-4" />

                            Refresh
                        </Button>
                    )}

                    <Button
                        onClick={() =>
                            handleOpenChange(false)
                        }
                    >
                        Close
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}