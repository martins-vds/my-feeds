import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Container,
  FormControlLabel,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useReadingAppearance, FONT_SIZES, LINE_HEIGHTS } from "../../hooks/useReadingAppearance";
import { usePublisherImages } from "../../hooks/usePublisherImages";

export function SettingsPage() {
  const { appearance, saveAppearance } = useReadingAppearance();
  const { allowed, setAllowed, canOptIn, operatorAllowed } = usePublisherImages();
  const [draft, setDraft] = useState(appearance);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const save = () => {
    setError(null);
    setSaved(false);
    try {
      saveAppearance(draft);
      setSaved(true);
    } catch (err) {
      setError(
        `Unable to save reading appearance${err instanceof Error ? `: ${err.message}` : "."}`
      );
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 2 }}>
      <Typography variant="h5" component="h1" sx={{ mb: 2 }}>
        Settings
      </Typography>
      <Stack spacing={3}>
        {error && <Alert severity="error">{error}</Alert>}
        {saved && (
          <Alert severity="success" role="status">
            Reading appearance saved.
          </Alert>
        )}
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="h6" component="h2">
            Reading appearance
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Saved for this account on this device. Changes affect article text, not audio speed or
            word timings.
          </Typography>
          <Stack spacing={2}>
            <TextField
              select
              label="Font size"
              value={draft.fontSize ?? "default"}
              slotProps={{ select: { native: true } }}
              onChange={(event) => {
                setSaved(false);
                setDraft({
                  ...draft,
                  fontSize: event.target.value === "default" ? null : Number(event.target.value),
                });
              }}
            >
              <option value="default">Default</option>
              {FONT_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}px
                </option>
              ))}
            </TextField>
            <TextField
              select
              label="Line height"
              value={draft.lineHeight}
              slotProps={{ select: { native: true } }}
              onChange={(event) => {
                setSaved(false);
                setDraft({ ...draft, lineHeight: Number(event.target.value) });
              }}
            >
              {LINE_HEIGHTS.map((height) => (
                <option key={height} value={height}>
                  {height}
                </option>
              ))}
            </TextField>
            <TextField
              select
              label="Text alignment"
              value={draft.textAlign}
              slotProps={{ select: { native: true } }}
              onChange={(event) => {
                const value = event.target.value;
                if (value !== "left" && value !== "justify") {
                  setError("Invalid text alignment");
                  return;
                }
                setSaved(false);
                setDraft({ ...draft, textAlign: value });
              }}
            >
              <option value="left">Left aligned</option>
              <option value="justify">Justified</option>
            </TextField>
            <Box
              sx={{
                fontSize: draft.fontSize ? `${draft.fontSize}px` : undefined,
                lineHeight: draft.lineHeight,
                textAlign: draft.textAlign,
              }}
            >
              Choose comfortable text settings for your reading. Highlighting follows the same words
              as the text reflows.
            </Box>
            <Button variant="contained" onClick={save}>
              Save reading appearance
            </Button>
          </Stack>
        </Paper>
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="h6" component="h2">
            Publisher images
          </Typography>
          <FormControlLabel
            label="Load publisher images for this account"
            control={
              <Checkbox
                checked={allowed}
                disabled={!canOptIn}
                onChange={(_, checked) => {
                  setError(null);
                  try {
                    setAllowed(checked);
                  } catch (err) {
                    setError(
                      `Unable to save image consent${err instanceof Error ? `: ${err.message}` : "."}`
                    );
                  }
                }}
              />
            }
          />
          <Typography variant="body2" color="text.secondary">
            Images are off until you consent. Loading them shares your IP address and may reveal
            which article you are reading to the publisher. This choice is saved for this account on
            this device.
          </Typography>
          {!operatorAllowed && (
            <Alert severity="info" sx={{ mt: 1 }}>
              Image loading is disabled by this app&apos;s operator. The operator must enable
              external images and rebuild the frontend before you can opt in.
            </Alert>
          )}
        </Paper>
      </Stack>
    </Container>
  );
}
