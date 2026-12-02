import { LocalizationProvider, DatePicker } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import { Field } from "react-final-form";

dayjs.extend(customParseFormat);

const required = (value) => (value ? undefined : "Pick a month");

// Month + year picker bound to a react-final-form field ("March 2025")
export const MonthYearPicker = ({ name }) => (
  <Field name={name} validate={required}>
    {({ input, meta }) => (
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <DatePicker
          views={["year", "month"]}
          openTo="month"
          label="Month"
          value={input.value ? dayjs(input.value, "MMMM YYYY") : null}
          onChange={(newValue) =>
            input.onChange(newValue && newValue.isValid() ? newValue.format("MMMM YYYY") : "")
          }
          slotProps={{
            textField: {
              size: "small",
              onBlur: input.onBlur,
              error: Boolean(meta.touched && meta.error),
              helperText: meta.touched && meta.error ? meta.error : "",
              sx: { width: 220 },
            },
          }}
        />
      </LocalizationProvider>
    )}
  </Field>
);
